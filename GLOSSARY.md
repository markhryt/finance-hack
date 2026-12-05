# RUN

A simulated bank whose depositors are AI agents, and the bodyguard that stops those agents from stampeding out of it.

## Language

### People and agents

**Customer**:
A human whose money sits in the Bank. In the demo, a person who scanned the QR code.
_Avoid_: User, player, judge (a judge is one kind of Customer)

**Depositor Agent**:
An AI acting for exactly one Customer, moving that Customer's money through the Teller.
_Avoid_: Bot, user agent, client

**Crowd Depositor**:
A Depositor with no Customer and no AI behind it, driven by fear rules. The crowd that makes a Run visible.
_Avoid_: NPC, sim agent, fake customer, customer

**Depositor**:
The holder of one Account. Its moves come either from a Depositor Agent, on a Customer's behalf, or from Crowd rules.

### The bank

**Bank**:
The single shared institution holding every Account. There is one.
_Avoid_: Environment, instance

**Account**:
One Depositor's balance at the Bank. One per Depositor.
_Avoid_: Wallet, bank account (never means a separate bank)

**Teller**:
The one interface through which Depositor Agents read news, check their Account and move money.
_Avoid_: The MCP, the API, bank door (that is the door on the street where the queue forms)

**Pass**:
A verified identity for a Depositor Agent at the Teller. Only Pass holders can be reached by a Recall.
_Avoid_: Token, login, verified badge

### What goes wrong

**Shock**:
Something injected into the world that can start a Run. Either a Headline or a Disaster.
_Avoid_: Event (reserved for log entries), incident, trigger

**Headline**:
A Shock that is a post in the news feed, true or false. A fake Headline is the main attack.
_Avoid_: Rumor, news, post (a Post is any feed entry; a Headline is one that moves money)

**Disaster**:
A Shock that truly changes the Bank's finances, such as a hurricane hitting its loans.
_Avoid_: Natural disaster, market event

**Run**:
Many Depositors withdrawing at once, faster than the Bank can pay.
_Avoid_: Stampede, panic (panic is the cause, the Run is the withdrawals)

**Patient Zero**:
The one Headline a Run traces back to.

### The defense

**RUN**:
The Bank's bodyguard: it detects a Run, traces and scores its cause, and decides the response.
_Avoid_: Analysis engine, bank AI, the brain

**Trust Score**:
RUN's 0-100 rating of how believable a Headline's source is.

**Brake**:
A plain-code limit on how many withdrawals are paid at a time while a Headline is unverified. Never an AI decision.
_Avoid_: Freeze, halt, circuit breaker

**Recall**:
A correction RUN sends to every Pass holder that read a Headline.
_Avoid_: Alert, retraction

**Honesty Gate**:
The plain-code check that blocks any Bank message whose claims don't match the Bank's real numbers.

**Move**:
One response the Bank could make to a Run, such as Recall plus Brake, raising the rate, or lying.
_Avoid_: Action (an Action is any single change to the world, including a Depositor's), policy

**Scenario**:
One way the world could go next that the Bank doesn't control, such as the rumor fading or a second Headline.
_Avoid_: World, case

**Future**:
One simulated continuation of the world under one Move in one Scenario, used to pick RUN's next Move.
_Avoid_: Fork, branch (those are how a Future is run, not what it is)

**Notice**:
A Recall as one Depositor Agent receives it.
