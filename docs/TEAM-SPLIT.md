# RUN: who builds what

## The whole thing in 30 seconds
- There's a fake bank with about 40 fake customers.
- Every customer has an AI agent that moves their money.
- A rumor starts, people panic, and they line up to pull their money out.
- Our bank AI has to calm things down fast. Before it does anything, it tests its options in 20 copies of the future and only does what works.
- It's also not allowed to lie. If it tries, it gets blocked.
- Judges join from their phones and become customers too.
- Everything shows up live on a big 3D screen.

**4 jobs. Each one can be built on its own, then we plug them together.**

---

## Person 1: The Bank World (the brain of the sim)
**What you build:** the fake bank and its customers, running as a simple loop on the server.
- The bank has cash, some investments it can sell, and an interest rate.
- 40 customers, each with:
  - some money
  - a fear level from 0 to 1
  - a few friends
  - a flag: does their agent have a verified pass or not
- Every tick (4 times a second):
  - Fear spreads from friend to friend.
  - The rumor makes it worse. A calm message from the bank makes it better.
  - If someone's fear goes over 0.7, they get in line. When they reach the door, they take their money and the bank's cash goes down.
- If the bank can't pay the line, the bank dies.
- **Same starting number = same result every time,** so we can copy the world and replay it exactly.

**Done looks like:** you run it in the terminal and see numbers go:
- with no help from the bank, the line grows and the bank dies
- with an honest calming message, the line slows down

If both happen, we have a demo.

**By when:**
- 12:30 working in text (most important milestone of the day)
- after that, help Person 2 run the 20 futures

**You give others:** the "state" (bank + all customers as one object) 4 times a second.

**Backup:** if the run doesn't look dramatic, turn the rumor up until it does. Keep it simple, no fancy math.

---

## Person 2: The Bank's AI (the star)
**What you build:** the AI that runs the bank during the panic.
- **Gemini looks at the situation and picks ONE move:**
  - raise the interest rate
  - post a message
  - sell some investments
  - borrow emergency cash
  - slow down withdrawals
- **The honesty check (normal code, not AI):**
  - When the bank AI writes a message, pull out what it's claiming, like "all deposits guaranteed" or "we have $50M in cash".
  - Check each claim against the real numbers. If it's not true, **block it**, show why, and make the AI rewrite it.
- **The 20 futures:**
  - Before each move, copy the bank world 20 times (5 moves x 4 versions) and play each one forward a minute.
  - Count which ones survive. This runs on **Archil** (their instant copies), which is our biggest prize.
  - **Backup:** if Archil is slow, run the copies on our own server, but still save every decision to Archil's git as the history.
- **5 forecaster agents** bet on which future works. The winner's move happens for real. Afterwards, the ones who bet wrong lose trust. **Cognee** remembers who was right.
- **Safety switch:** with safety OFF, the AI is allowed to lie. People calm down for a bit, then find out, and a bigger second run kills the bank. That's our ending.

**Done looks like:**
- the AI picks a move every few seconds
- a lie gets blocked with a reason
- the 20 futures give a winner

**By when:**
- 1:30 AI + honesty check
- 2:30 futures + forecasters

**You need from others:** Person 1's world, so you can copy it and play it forward.

---

## Person 3: The 3D Screen (what judges remember)
**What you build:** the big screen everyone watches, in three.js in the browser.
- A street and a bank seen from above at an angle, like a city game.
- Inside the bank, a **pile of cash that shrinks** as money leaves.
- 40 little people:
  - **green = calm, yellow = worried, red = panicking**
  - judges' people have their **name floating above them**
  - people with a verified pass get a small badge
- Panicking people walk to the door and form a **line**. When they reach it, cash flies out to them.
- The bank's message shows as a sign on the building. If it's a lie, it gets a big **red BLOCKED stamp.**
- **The wow moment:** the camera pulls back into a **grid of 20 tiny banks** (the 20 futures). The ones that fail go dark. The winner glows, and the camera zooms back into it.
- **Ending:** in the safety-off replay, the cash hits zero and **the bank's lights go out.**

**Done looks like:** the screen moves on its own from the live data, no clicking needed.

**By when:**
- 3:00 connected to live data
- start with fake data at 11:00 so you're not waiting on anyone

**You need from others:** the live state + events from the server (Person 4 sets that up).

**Backup:** if 3D isn't ready by 3:00, show a simple 2D version (dots for people, a bar for cash, a grid for futures). The story still works. Use simple low-poly people, nothing detailed.

---

## Person 4: Phones, Live Data, Hosting, Video (glues it all together)
**What you build:**
- **The phone page** (judges scan a QR code):
  - type your name, get $10,000 in the bank
  - a switch: "my agent has a verified pass"
  - a big **Withdraw** button
  - the bank's latest message
  - pressing Withdraw makes your little person walk to the door on the big screen
- **The live pipe:** the server sends updates to the phones and the 3D screen in real time.
- **MongoDB:** every withdrawal, message, block and decision gets saved, and MongoDB's live feed pushes it out. That's how we use MongoDB, and it's real, not fake.
- **You.com:** pulls a real headline to start the rumor, plus real facts with sources the bank is allowed to quote (like the FDIC insurance limit).
- **Hosting:** put the server online on AWS so judges' phones can reach it. **Live link by 2:00.**
- **The number:** at 2:30, run the sim 30 times, safety on vs off and passes vs no passes, and write down how often the bank survives.
- **Wrap-up:** the README listing every sponsor tool we used, the 2-3 min demo video, and the submission.

**Done looks like:** a judge scans the QR code, presses Withdraw, and sees their person walk to the bank on the big screen.

**By when:**
- 1:30 phone page works locally
- 2:00 online
- 4:00 video recorded
- 4:30 submitted

---

## How the pieces talk (agree on this at 11:00, takes 15 min)
- The server sends **"state"** 4 times a second: the bank's cash, the rate, the message, and every person's fear, status, pass and name.
- The server sends **"event"** when something happens: withdrawal, blocked lie, decision, futures result, forecaster scores.
- **Phones send:** join (name, pass yes/no) and withdraw.
- **An admin button sends:** start rumor, safety on/off, reset.

Agree on this first and nobody waits on anybody.

## The day
| Time | What |
|---|---|
| 9:30 | Doors. Ask Archil for credits, Coder what counts as using Coder, and whether we can win more than one prize. |
| 11:00 | Agree on the messages above (15 min), then everyone builds. |
| 12:30 | Person 1's bank world works in text. **Most important check.** |
| 1:30 | Lunch. Bank AI + honesty check done. Phone page works. |
| 2:00 | Online link works. |
| 2:30 | 20 futures + forecasters done. Run the 30 tests for our number. |
| 3:00 | 3D connected (or switch to 2D). |
| 3:15 | **Stop adding stuff.** Only fix bugs. |
| 3:15-4:00 | Practice the demo, record the video, finish the README. |
| 4:30 | Submit. |

## The demo (3 min)
1. Judges scan the QR code and join.
2. The rumor hits and the line forms.
3. The bank AI tries a lie and gets BLOCKED.
4. The 20 futures, then the winner is picked.
5. Pass holders calm down first and the bank survives.
6. Replay with safety off: it lies, they find out, the lights go out.
7. Our number: "with safety on the bank survived X out of 30, with it off Y out of 30."

## Rules for us
- No code before 11:00. The hack says build it on the day.
- Every key goes in a private .env file, never in GitHub.
- If you're stuck for more than 20 minutes, say so out loud.
- Working and simple beats fancy and broken.
