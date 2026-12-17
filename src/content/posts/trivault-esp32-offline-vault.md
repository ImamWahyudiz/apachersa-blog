---
title: "TriVault: I built an offline ESP32 vault that unlocks with a card, a PIN, and a blink of your phone screen"
description: "How I built TriVault, an air-gapped ESP32 data vault that combines RFID, a PIN over X25519, and an 8-bit code flashed from a phone screen into a photoresistor, plus the PIN bug I found in my own design."
date: 2026-12-18
tags: [esp32, iot, security, arduino]
---

![TriVault cover: an 8-bit optical code waveform next to the three factors](../../assets/trivault/cover.png "TriVault: card + PIN + a blink of your phone screen")

You tap a card on a reader. A green LED lights up.

In a lot of IoT projects, that's the whole security story. One factor, often a card anyone can clone, and sometimes a cloud server in the middle deciding whether you're allowed in.

For my mobile computing course I wanted to see how far I could push the other direction with parts from a hobby kit: no internet, no cloud, no certificate authority, just one ESP32 and a few cheap sensors on a breadboard.

So I built **TriVault**. It's a coursework prototype, not a production security product, but it makes you prove three different things before it shows you anything, and each one travels over a different physical signal.

## Three factors over three kinds of signal

To read what's inside the vault, you need all three at the same time:

- A MIFARE card you tap on the reader, over 13.56 MHz RFID.
- The card's PIN, proven from your phone over 2.4 GHz Wi-Fi.
- Your phone screen held against a light sensor, blinking an 8-bit code over visible light.

That's where the name comes from. The idea is that an attacker has to win on all three channels at once, and the last one requires physically standing at the device.

## What it's made of

Nothing exotic:

- ESP32 DevKit V1
- RC522 RFID reader with MIFARE Classic 1K cards
- A 3-pin LDR module (photoresistor + LM393 comparator with a trimmer pot)
- A buzzer and three LEDs (red, yellow, green)

![Wiring schematic for TriVault](../../assets/trivault/wiring.png "ESP32 DevKit V1 with the RC522 on SPI, the LDR module on GPIO 32, the buzzer on GPIO 25, and three status LEDs")

The ESP32 runs its own Wi-Fi access point (`TriVault-Node01`) and serves three small web pages straight from flash: a user page, an admin console, and a tracker page that mirrors the Wi-Fi traffic. The tracker turned out to be great for demos, because you can show an audience that only ciphertext ever goes over the air.

## What happens during one unlock

![TriVault architecture](../../assets/trivault/architecture.png "The MIFARE card, the ESP32 node, and the browser client, connected over RFID, Wi-Fi, and an optical channel")

A full unlock goes through four steps:

1. Tap. The ESP32 reads sector 1 of the card. Block 4 holds a rolling key that gets replaced on every tap, and blocks 5 and 6 hold a per-card X25519 private key.
2. Handshake. The phone and the ESP32 run an X25519 key exchange in three messages, with the phone committing to its key before it sees the ESP32's.
3. PIN. The phone proves it knows the PIN, using a key derived from that exchange.
4. Light. Both sides compute the same 8-bit short authentication string (SAS). The phone flashes it into the light sensor, and if it matches, the ESP32 decrypts the document and sends it back encrypted.

When everything checks out, the green LED lights up and the phone shows the document along with a one-time code.

## Sending bits with a phone screen

This was the part I enjoyed building the most.

There's no camera on the ESP32 side, just a photoresistor wired to a comparator. That gives you exactly one bit of information at a time: bright or dark. So instead of brightness patterns, the phone encodes bits as how long the screen stays white.

| Symbol | White for | Accepted window |
| :--- | :--- | :--- |
| SYNC | 920 ms | 780 to 1150 ms |
| bit 0 | 160 ms | 60 to 270 ms |
| dead zone | none | 271 to 439 ms is rejected |
| bit 1 | 560 ms | 440 to 760 ms |

Every pulse is followed by 240 ms of black, so one full frame takes about 6.4 seconds for 8 bits. That's slow, but it only ever has to carry one byte.

The pulses are this wide for two reasons:

- CdS photoresistors are slow. They take tens of milliseconds to settle after the light changes.
- The ESP32 is busy. It's running Wi-Fi and a web server at the same time, so the main loop gets jittery.

The dead zone in the middle matters too. A pulse that's "kind of long" doesn't get rounded to a 0 or a 1, it just fails. A random flashlight wave fails the same way.

To see how much timing slop the decoder can take, I ran the actual decoder on my laptop against simulated frames for all 255 possible codes, adding random jitter to every pulse:

| Jitter per pulse | Codes decoded |
| :--- | :--- |
| none | 255 / 255 |
| ±60 ms | 255 / 255 |
| ±110 ms | 215 / 255 |

So there's a comfortable margin for a phone's frame timing, and it's also clear where things start to fall apart.

## Why the light step is there

The phone and the ESP32 talk over an open Wi-Fi network. That means a man-in-the-middle could sit between them and quietly run two separate key exchanges, one with each side.

The usual fix is to have both ends compute a short code from everything they saw, then compare it over a channel the attacker can't fake. Bluetooth pairing does exactly this when it asks you to confirm a 6-digit number.

In TriVault, that second channel is the light. To fake it, an attacker would have to be physically holding a screen over the sensor. And because the phone commits to its key before seeing the ESP32's, an attacker can't keep trying keys until one happens to produce a matching code. With 8 bits, a single blind guess still has a 1 in 256 chance per tap, which is a trade-off I accepted to keep the transmission around 6 seconds.

## Making a flash dump boring

Every card gets its own X25519 key pair. The private key lives only on the card, and the ESP32 only keeps the card's public key.

When the admin saves a document for a card, the ESP32 encrypts it to that public key (ECIES-style: an ephemeral X25519 key, a SHA-256-based stream cipher, and an HMAC tag), then throws the ephemeral private key away.

So if someone dumps the ESP32's flash, all they get is ciphertext and public keys. The document can only be opened while the matching card is sitting on the reader. A nice side effect is that the admin can update a card's document without the card being anywhere nearby.

## The hole I found in my own protocol

When I went back over the protocol before writing this post, I found a real problem.

The PIN proof was a hash of the PIN verifier, the tap nonce, and the phone's public key. Apart from the PIN itself, every one of those inputs was visible to anyone on the open Wi-Fi network. A 6-digit PIN only has a million possibilities, so I wrote a small brute-force loop, gave it one captured transcript, and it recovered the PIN in about 4 seconds on a single laptop core.

The fix was to move the PIN proof after the key exchange and key it with the X25519 shared secret:

```text
K_pin    = SHA-256("PINKEY" || K_x25519 || R_C || R_S)
pinProof = HMAC-SHA256(K_pin, "PINPROOF" || pinHash || tapNonce || PK_C || PK_S)
```

A passive sniffer never learns `K_x25519`, so a captured transcript is no longer enough to test PIN guesses.

While I was in there, I cleaned up a few more things:

- The final payload had no integrity check. It was encrypted, but someone on the network could still flip bits in it. It now carries an HMAC tag that the phone checks before decrypting.
- The browser could fall back to `Math.random()` if the secure random API was missing. Now it refuses to run instead.
- My README claimed the session key was "bound to all three bands". It does mix in a hash from the card, but that hash is sent to the phone in the clear, so it doesn't make the key any harder to guess. The confidentiality really comes from X25519, and the docs now say so.

## Testing the crypto I wrote by hand

Hand-written crypto needs to be checked against known answers, so I added a host-side test program that compiles the firmware's crypto header with plain `g++`. It covers:

- SHA-256 against the FIPS 180-4 examples, including the million-`a` one
- X25519 against the RFC 7748 test vectors, plus rejection of low-order points
- The sealed box: round trip, tampered ciphertext, wrong card, and wrong UID
- The rolling key and the 3-strike clone quarantine
- The light decoder, including the jitter sweep above
- The new PIN proof and payload MAC

All 30 checks pass. The browser side is a separate JavaScript implementation, so a second script loads the actual client code from `web_ui.h` in Node.js and checks that it produces byte-identical PIN proofs and MAC tags to the C firmware.

```bash
g++ -std=c++14 -O2 -I trivault_esp32 tests/host_test.cpp -o host_test
./host_test
node tests/crosscheck_js.js trivault_esp32/web_ui.h
```

## What it still doesn't protect against

Some of TriVault's limits are hard ones, and I'd rather list them than hide them:

- MIFARE Classic is broken. Its Crypto1 cipher has been cracked for years, so someone who gets the card for a few minutes with the right tool can read the private key off it. The rolling key only tells you a clone exists after one copy gets used. A real product would use DESFire EV2/EV3 or NTAG 424 DNA.
- Active attackers on the Wi-Fi can still get the PIN. A passive sniffer can't anymore, but someone sitting in the middle, with a fake `TriVault-Node01` hotspot or by ARP-spoofing the real one, receives a PIN proof bound to their own key and can brute-force that. The light check aborts their session, but by then the PIN has already leaked.
- The admin console ships with PIN `1234`, and its login can be brute-forced from sniffed traffic. Change it before any demo on a shared network.
- An 8-bit SAS means a 1 in 256 chance for a man-in-the-middle on every tap.
- The ProVerif model in the repo is a symbolic sketch. It treats the light channel and the card as trusted channels, and it doesn't model the PIN.

## Trying it out

You don't need the hardware to see how it works. The [browser simulator](https://imamwahyudiz.github.io/Trivault/simulator/) runs the whole flow, from the card tap and the handshake to the light flash and the live packet view, right in the browser.

If you want to build one, the repo has the firmware, the wiring guide, an interactive 3D model of the enclosure, and a 17-wire assembly checklist. The source code is on GitHub: [ImamWahyudiz/Trivault](https://github.com/ImamWahyudiz/Trivault).

## What comes next

In the end, the most useful part of this project wasn't any single factor. It was learning that the physical layer is a great place for a security check, because "you have to be standing here, holding your phone against this sensor" is easy to explain and hard to fake from across the room. It also reminded me to audit my own design like it belongs to someone else. The PIN bug wasn't subtle once I looked at what actually crossed the network. I just hadn't looked.

Next on my list are replacing the PIN step with a proper PAKE (CPace) so active attackers on the Wi-Fi get nothing to brute-force, moving to a card that isn't already broken, and measuring the light channel on real phones under different room lighting instead of only in simulation.
