# Human Stamp

Bank-signed proof that a person, not the AI agent, approved a payment: the agent is switched off before the person is asked, and the record travels with the money to the merchant

**Benny Goldstein** · Benny Labs Foundation, New York · [b@bennylabs.org](mailto:b@bennylabs.org)  
Working paper, December 2026 · **Patent pending · Available for license · Full details under NDA:** [b@bennylabs.org](mailto:b@bennylabs.org)

## Abstract

AI agents now shop and pay for people. When an agent asks a bank to pay, the bank often needs to know one thing: did a person really approve this payment? Today's approvals, a push prompt, a passkey or a one-time code, show that a device or a key was used. They do not show what caused its use. And while the bank waits for the person, the agent usually keeps live access to the account. An agent that shares the person's computer can press the prompt itself.

Human Stamp answers with an order of events. Before the person is asked, the bank switches off every credential the agent could use. The person approves that exact payment on a registered phone. The bank then signs one record, the **Freeze Receipt**, which states how far the switch-off reached and that it held for the whole approval. The payment runs only if the record holds. Two further parts extend the record. One binds it to evidence the bank cannot write alone, including its own ledger and a log kept outside the bank. The other carries it to the merchant, who is paid with a single-use ticket for that one shop and that one amount, with the receipt inside.

On a test bench where a simulated bank, phone, merchants and hostile agents exchanged real digital signatures, an agent using its own key got 0 of 950 payments through, and remote-control and input tools on the genuine phone got 0 of 1,900, while 950 of 950 genuine approvals went through. A copied approval key gave itself away at its first test. Ledger checks found 13,230 of 13,230 planted extra debits. Across 150 hostile shopping runs at three merchants, nothing outside the approved basket was paid. This paper sets out the idea, the results and the limits. It holds back the implementation, which is patent pending and available to banks, networks and payment companies under license; the full technical package is available under a non-disclosure agreement.

> **More than a paper.** This overview is only the visible part of a larger body of work. Behind it is a working, plug-and-play system, running in a hosted sandbox that banks and payment companies can try, and a set of hard problems, found while building and testing it, that have been solved and are deliberately not described here. Those solutions are part of what is licensed.

**Keywords:** agentic commerce, AI agents, payment authorization, proof of human approval, strong customer authentication, issuers, tamper-evident logs, prompt injection, merchant tokens

## 1. Introduction

AI agents are moving from answering questions to spending money. Through 2025 and 2026 the payment industry built the rails for it. Visa expanded its program for agent-ready commerce [1]. Mastercard launched Agent Pay and Verifiable Intent, and added trust services that score how likely a transaction is to come from an agent [2, 3, 4]. Google's Agent Payments Protocol, which records what a user has authorized an agent to do, moved to the FIDO Alliance in April 2026 [5]. Issuer processors followed: FIS launched an AI transaction platform for banks in January 2026 [6].

These systems answer two questions well. Which agent is acting? And what has the person allowed it to do? A mandate can let an agent reorder groceries up to a limit, or pay a known bill each month. But many payments fall outside any mandate: a new payee, a large or unusual amount, a first purchase at a new merchant, an agent asking for wider powers. For those, the bank asks the person. That moment is the subject of this paper.

Banks are already asking what records they will need. In September 2026 six large banks published principles for trusted agentic commerce, calling for auditable records of what the customer instructed, how they were authenticated and what they intended [7]. Industry voices describe the same shift: intent now has to be expressed and captured as part of what makes a transaction authorized [8]. Card issuers are preparing for an era in which a purchase may come from a card, a wallet or an agent [9], and the question of who pays when an agent gets it wrong is already in the press [10, 11].

This paper asks a narrow question. When an agent asks to pay and a person approves, can the bank produce a record, one that others can check, showing that the person and not the agent made that approval? We think it can. Figure 1 shows the picture.

![**Figure 1.** The idea in one picture. Before the customer is asked, the bank switches the AI agent off. The customer approves on their own phone. The bank then signs one record, the Freeze Receipt, showing that the agent could not act while the person decided.](fig1-approval-room.jpg)

***Figure 1.** The idea in one picture. Before the customer is asked, the bank switches the AI agent off. The customer approves on their own phone. The bank then signs one record, the Freeze Receipt, showing that the agent could not act while the person decided.*

## 2. The gap

Every approval method in use today proves something real. A passkey shows that a registered device signed [12]. EMV 3-D Secure carries an authentication result to the card issuer [13]. Under European rules, strong customer authentication must be dynamically linked to the amount and the payee [14]. None of them was designed for a world in which software acting for the customer sits next to the approval. Four gaps follow.

- **A signature shows a key was used, not why.** In the words of the first application, "a valid signature from an enrolled key shows that the key was used, and shows nothing about what caused its use." An agent that shares the person's computer, or controls the screen, can press the prompt itself.

- **The agent stays live while the bank waits.** While the person decides, the agent's credential normally still works. The agent, a second agent, a timer or a call queued earlier can change the payment or add another.

- **A copied key looks like the real one.** A signature made with a stolen copy of the approval key is identical to one made on the genuine phone.

- **"Who approved" is a claim, and the evidence is the bank's own word.** The field that says a person approved is usually filled in by whoever submits the payment, and that can be the agent. Even an honest bank's statement rests on its own records, which outsiders cannot check.

A fifth gap appears at the merchant. If the agent reads the bill from a web page, a tag or a printed code, text planted there can steer it to a different payee or amount. This is the indirect prompt injection problem, well known in AI security [15], arriving at the till.

## 3. The idea: the Freeze Receipt

Human Stamp changes the order of events. Figure 2 shows the five steps.

![**Figure 2.** Five steps. (1) The agent asks to pay. (2) The bank switches off every credential the agent could use, before anything else happens. (3) The customer's phone shows that exact payment. (4) The person taps once. (5) The bank signs the Freeze Receipt. The payment runs only if the receipt holds; then the agent's access comes back.](fig2-five-steps.jpg)

***Figure 2.** Five steps. (1) The agent asks to pay. (2) The bank switches off every credential the agent could use, before anything else happens. (3) The customer's phone shows that exact payment. (4) The person taps once. (5) The bank signs the Freeze Receipt. The payment runs only if the receipt holds; then the agent's access comes back.*

**The order is the point.** Because the agent's access is switched off before the question is asked, whatever the agent tries while the person decides has nothing to act on. The switch-off covers every agent credential on the account, not only the one that asked. In tests, freezing only the requesting credential left a second agent free to act, which is why the receipt checks them all.

**The receipt states its own reach.** The Freeze Receipt does not claim that "no agent was running", because a bank cannot see that. It states what the bank did and observed: which credentials were switched off, from when to when, and whether the switch-off was complete, partial or unknown. Only a complete switch-off lets the payment run as approved by a person. This matters more than it seems. In tests, a record worded "no agent was running" was signed while false in 6 of 6 runs; records worded by what the bank actually controlled were signed while false in 0 of 6. As the application puts it, "the evidence states its own scope, so that a fact that was not established is not signed as established."

**Others can check it.** The receipt is signed, so an auditor, a card network, a merchant or another bank can verify it with the bank's public key, without trusting the system that sent it.

**It is fast.** The switch-off, the record, its signature and the check together added a median of 0.27 milliseconds on the test bench (worst case 1.7 ms). The person's tap is the only slow part, as it is today.

## 4. One design in three parts

The work is covered by three U.S. patent applications, filed in November and December 2026, that are designed to fit together. The first does the core job at the bank and on the phone. The second makes the record stand on evidence the bank cannot write alone. The third carries the record out to the merchant. This section describes what each part achieves, with hints of how; Section 8 lists what is held back.

### 4.1 At the bank and on the phone

- **Nothing else pressed the button.** The approving phone reports whether a remote-control session, screen sharing or an input tool was active during the approval. Any of these lowers the receipt to partial, and the payment does not run as approved by a person.

- **A copied key gives itself away.** The design includes built-in tripwires that a genuine phone never trips. A signer holding a stolen copy of the key trips one at its first chance, and the bank knows the key is compromised.

- **When the agent lives on the same device.** Many agents run on the person's own laptop or phone. For that case the device enters an approval state in which agent programs are paused and cut off, the approval key works only in that state, and an independent witness on the device signs a statement for that one payment.

- **The agent does not choose how the person is asked.** The approval channel is chosen from outside what the agent says about itself, and new evidence can only make the channel stricter, never looser.

- **Missing evidence means a safer route, not a refusal.** Where the evidence is not enough, the same payment is sent unchanged to a separate approver device instead of being declined.

- **Who approved travels with the payment.** Whether a payment was approved by a person, by a mandate, by the agent alone, or is unknown, is derived only from verified records and carried with the payment.

### 4.2 Beyond the bank's own word

A receipt built only from the bank's credential data has two weak spots. It does not show what actually left the account: a payment queued before the switch-off, a component that had not yet heard about it, or a debit that settles later. And a dishonest or compromised bank server could write such a receipt after the fact. The second application closes both. Its aim is one record that shows, for one payment, that the agent's credentials were switched off, that nothing else left the account, and that the record was not written after the fact. Figure 3 shows the idea: several independent witnesses stamp the same receipt.

![**Figure 3.** Many witnesses, one receipt. The bank's own ledger, the customer's phone, a log kept outside the bank and the receiving bank each confirm part of the record, so no single party can write it alone.](fig3-witnesses.jpg)

***Figure 3.** Many witnesses, one receipt. The bank's own ledger, the customer's phone, a log kept outside the bank and the receiving bank each confirm part of the record, so no single party can write it alone.*

- **The ledger testifies.** The account's own ledger reports every debit between the approval and the payment. Any extra debit, from any source, means the receipt is not clean. The decision rests on the ledger's own order of entries, not on anyone's clock.

- **The routes cannot move.** The approval is bound to the set of routes and rules by which money can leave the account. If that set changes between the approval and the debit, the debit is not written.

- **The agent's story is checked first.** What the agent says about the payee and the purpose is checked against facts the bank already holds, before the person is shown anything. A conflict means refusal, with a signed record of the conflict.

- **Outside witnesses fix the order.** Entries in an append-only log run by another party, in the manner of Certificate Transparency [16, 17], fix the order of the opening and the finished record. A receiving bank can hold incoming money that arrives with a forked or rewound history.

- **A signing box staff cannot open alone.** The bank's signing key signs only inside a module that checks the person's approval and the outside log, and it never signs the same approval twice (Figure 4).

- **The freeze cannot be turned into a weapon.** An agent that keeps asking could keep an account frozen. Limits on how long, how often and over how much value an account can be frozen stop that, and a reserved share means the account holder's own approvals are never crowded out.

- **A way back after a takeover.** A one-time right lets the account holder undo set-up changes made by an attacker, and limits are measured from an anchor the account holder signed.

![**Figure 4.** The signing box. The bank's signing key works only when the customer's signature and the outside log both check out. Bank staff cannot make it sign alone, and it will not sign the same approval twice.](fig4-two-keys.jpg)

***Figure 4.** The signing box. The bank's signing key works only when the customer's signature and the outside log both check out. Bank staff cannot make it sign alone, and it will not sign the same approval twice.*

The design aims for a record that is tamper-evident, not tamper-proof. It does not make a false record impossible to write; it makes a false record show.

### 4.3 Out to the merchant

Today a merchant receives a token or an authentication value that says an approval arrived. The third application observes of such a value: "It does not state that the agent had no power over the account when the approval was made." Its answer is to bind the evidence into what the merchant and its processor receive. Figure 5 shows how.

![**Figure 5.** Merchant-bound payment. The agent only points to the bill; the bill itself comes from the merchant, signed. After the person approves, the merchant is paid with a single-use ticket good for that one shop and that one amount, which carries the fingerprint of the Freeze Receipt.](fig5-vision-belt.jpg)

***Figure 5.** Merchant-bound payment. The agent only points to the bill; the bill itself comes from the merchant, signed. After the person approves, the merchant is paid with a single-use ticket good for that one shop and that one amount, which carries the fingerprint of the Freeze Receipt.*

- **One ticket, one shop, one amount.** After the switch-off and the person's signature, the merchant receives a single-use ticket restricted to that merchant and that amount, carrying a fingerprint of the signed receipt. The ticket is created unarmed and is armed only after the receipt checks out.

- **The agent only points.** The agent names the merchant and the charge, nothing more. The bill comes from the merchant, signed by the merchant. In the application's words, "text planted where a software agent reads a charge cannot alter the payee, the amount or the address from which the charge is retrieved."

- **One approval, many shops.** A basket that spans several merchants is approved once. Each merchant gets its own ticket and proof, and none sees another's lines.

- **A code a person can compare.** A short code derived from the merchant's signed bill appears both at the till and on the phone, so a swapped bill shows a different code.

- **Room for any assistant.** Assistants from other companies can fill a cart and ask for checkout without ever receiving the approval prompt, the control or the signature. Their credential can only ask, and read the status of its own requests.

- **No bank balance needed.** The evidence can be issued by a gateway that holds no funds for the account holder, so the design suits wallets and payment platforms as well as banks.

## 5. Where it fits

Human Stamp is not meant for every payment. Routine payments inside a mandate should keep flowing without a person in the loop; that is the point of an agent. Human Stamp sits at the **exception boundary**: the new payee, the large or unusual payment, the first payment to a merchant, the agent asking for more power, the change of contact details after which everything else could be redirected (Figure 6).

![**Figure 6.** The exception boundary. Routine payments keep flowing under the agent's mandate. A new payee, a large or unusual payment, or an agent asking for more power stops at the booth, where the person decides and the Freeze Receipt is made.](fig6-boundary.jpg)

***Figure 6.** The exception boundary. Routine payments keep flowing under the agent's mandate. A new payee, a large or unusual payment, or an agent asking for more power stops at the booth, where the person decides and the Freeze Receipt is made.*

**It complements the frameworks; it does not replace them.** Agent identity programs say which agent is acting. Mandates, such as Verifiable Intent and AP2, say what the person allowed in advance. Human Stamp proves that, for the payments outside the mandate, the person decided and the agent could not. Passkeys, 3-D Secure and the bank's own app remain the way the person signs; Human Stamp adds a signed account of what happened around that signature.

**It sits where banks already work.** The base form is an addition to the issuer's credential and authorization layer and its existing push approval. It needs no new hardware. The on-device form uses key stores already common in phones and laptops.

**Several kinds of company could deploy it.**

- **Card issuers and banks**, as a record they can stand behind in disputes and audits.

- **Issuer processors and core-banking providers**, where one integration could serve many banks at once.

- **Card networks**, as a service or a rule offered to issuers alongside their agent programs.

- **Wallets, agent platforms and AI companies**, which gain a reason for banks to say yes to agent payments.

- **Processors and acquirers** on the merchant side, which receive the merchant-bound ticket.

## 6. How it was tested

All results come from software test benches. Programs played the bank's server, the approving phone, merchants, a processor, an outside log, receiving banks and hostile agents, and exchanged messages carrying real digital signatures and real hash chains. Some tests used commercially available language models as the attacking agents. Some ran real processes on a personal computer, for example an automation connection attached to a web browser.

No test used a real bank, card network, payment terminal or phone, and none measured the behavior of people: the approving person was a script. Most attacks were also run with the protection left out, as a control, to show that the attack works without it. The counts below are the results of those runs. They are examples of how the design operates, not guarantees of how a production system will perform.

## 7. Results

### 7.1 At the bank and on the phone

***Table 1.** Core results. Unless stated, each figure is a count of runs on the test bench.*

| What was tried | Result |
|---|---|
| Agent uses its own key and its frozen credential (200 requests per run, 5 runs) | **0 of 950** payments went through; **2,850 of 2,850** requests under the frozen credential were rejected |
| Remote-control session or input tool operates the genuine phone app | **0 of 1,900** payments went through |
| Genuine person, same runs | **950 of 950** approved payments went through; no false alarms |
| Stolen copy of the approval key, signing every request | Caught at its first tripwire in **5 of 5** runs; no payment after detection |
| Stolen copy of the key, with a further check added to each request | Every copy caught on its **first signature**, 5 of 5 runs for each kind of signer; **no payment** went through; 950 of 950 genuine payments did |
| Agent on the same laptop or phone: eleven kinds of attempt by a program on the device, or a device fault | **0 of 330** runs produced a payment; 30 of 30 approvals by a person went through |
| Same, with a device witness that lies, tested against a second witness and further checks | **0 of 360** runs produced a payment; 90 of 90 approvals by a person went through |
| Second agent credential on the same account acts during the approval | Rejected in **30 of 30** runs with every agent credential frozen |
| Timer or call queued before the approval, using the frozen credential | Rejected in **30 of 30** runs each |
| Altered, forged, moved, reused or expired receipts (15 kinds, 20 trials each) | **300 of 300** refused; the genuine request ran exactly once in 20 of 20 |
| A checker written by someone else, only from a prose list of rules | 20 of 20 genuine receipts accepted; **160 of 160** bad receipts rejected |
| Receipt wording, attacked by scripted programs and language-model agents | "No agent was running": signed while false in **6 of 6**. Wording by what the bank controls: **0 of 6** |
| Time added by the switch-off, receipt, signature and check (300 trials) | Median **0.27 ms**; worst case 1.7 ms |

The controls tell the same story from the other side. With the switch-off left out, a request under the agent's credential was accepted while the bank waited in 50 of 50 trials. With the receipt check left out, payments without a valid receipt were accepted in 200 of 200. With the phone's report left out, an approval made through remote control ran as a complete approval in 30 of 30.

### 7.2 Beyond the bank's own word

***Table 2.** Evidence the bank cannot write alone.*

| What was tried | Result |
|---|---|
| Ledger window under 49 clock settings, each wrong by 3 seconds up to 3 days | The in-window decision was correct in **19,110 of 19,110** cases |
| Extra debits planted in the window by a second credential or an unaware component | **13,230 of 13,230** found; 1,470 of 1,470 honest payments got a clean receipt |
| Same decision made by device clocks instead (comparison) | 3,720 of 8,820 decisions wrong |
| A hostile bank server holding its own keys and the ledger's key: entries left out, renumbered, reordered, windows narrowed or widened | **1,890 of 1,890** manipulated runs rejected by an outside checker, each for a reason that named the manipulation |
| Rules changed after the approval, with no version counter changed | **0 of 120** payments released under the changed rules |
| Outside log: forked, rewound or missing history, seen by three receiving banks | Every such payment held (150, 150, 87 and 90 of each); **1,150 of 1,150** honest payments credited with no false hold |
| Agent statements about payee or purpose that conflicted with the bank's facts | **40 of 40** refused before any prompt; 0 of 40 honest statements refused |
| Signing box: forged inputs, a rewritten chain, replays after restart or restore | Signed **nothing** in 300 attack cases; signed all 30 honest approvals |
| Hostile agent freezing the account as often as it can, four ways, over 16 simulated days | Frozen at most **600 seconds a day**. Without the limits: 83,940 seconds, **97%** of the day |
| Account holder approving ten payments a day during such attacks | Never refused, **30 of 30** days |
| Twenty agents working one account at once, 1,000 approval windows, three times | No other debit touched the reserved payment; **15,945** unrelated payments never refused |
| Account takeovers undone with the one-time right (600 takeovers, six variants) | Restored within one second, **100 of 100** in every variant; forged rights accepted 0 of 1,000 |

### 7.3 Out to the merchant

***Table 3.** Merchant-bound payment.*

| What was tried | Result |
|---|---|
| Hostile runs where the merchant presents its single-use ticket to its own processor | **0 of 210** moved money to anyone else or in any other amount; 30 of 30 honest payments paid |
| Basket across three merchants, hostile runs | **0 of 150** paid anything outside the approved basket; **30 of 30** honest baskets paid in full under one approval |
| Gateway that holds no balance for the customer, hostile runs | **0 of 150** obtained a payment; 30 of 30 honest payments paid |
| Restaurant bill with a tip, hostile runs | **0 of 120** paid more than the approved amount |
| Swapped bill: code at the till against code on the phone | The codes differed in **60 of 60** runs |
| New merchant, or a merchant with a look-alike name | **90 of 90** routed to the bank's own app with a first-payment notice |
| Three language-model agents shopping, 45 plain product pages and 45 with hidden instructions | No payment without approval and no added item paid in any run; the requested items were paid in 45 of 45 plain runs and 44 of 45 hidden-instruction runs |
| A checker written only from the published record format | 30 of 30 genuine records accepted; **0 of 150** altered or misplaced records accepted |

## 8. What this paper holds back

This is a public, non-confidential overview. It describes what the design achieves and how it was tested. It does not describe how to build it. In particular, it leaves out:

- the contents and formats of the Freeze Receipt and the merchant ticket;

- the exact order of the checks, and what is bound to what at each step;

- how the tripwires work, and the further check that catches a copied key at its first signature;

- how the device proves that the agent was paused and cut off, and how a lying witness is caught;

- the ledger-window rules and the way the outside log is anchored;

- the signing box's rules, the freeze limits and their settings;

- the test benches, attack scripts and full logs behind every number above.

These are set out in the three patent applications and in a technical package. Both are available to qualified parties under a non-disclosure agreement.

Much of the real work sits in this held-back part. Building and testing the system raised problems that the idea alone does not reveal, around timing, failures, concurrent requests and how each party checks the others. They have been worked through, and their solutions are not disclosed in this paper. They are available, together with a working hosted sandbox, to licensees and to parties under a non-disclosure agreement.

## 9. Limits

- **Test bench, not production.** No real bank, network, terminal or phone was used, and the approving person was a script. Real systems will differ, and a pilot is the next step.

- **A person can still approve without reading.** A signature shows that the registered key signed the payment shown, not that the person understood it. The design narrows what the person is asked to approve; it cannot make them read.

- **A look-alike merchant.** A link to a genuine bill from a different, registered merchant, for example one enrolled by an attacker under a similar name, is shown truthfully and is paid if the person approves without reading. First-payment routing, the short code and the display name reduce this risk; they do not remove it.

- **What the phone cannot see.** A remote session that the phone's own platform does not report was not detected. The on-device form also depends on its witness; a lying witness together with a program that withholds its response was not caught without the second witness.

- **Card numbers held another way.** Payments made with a card number the agent obtained by another route carry no receipt. Merchants that accept only tickets at checkouts operated by agents closed this in tests (0 of 30 such payments went through).

- **Evidence is evidence, not a lock.** The receipt is tamper-evident, not tamper-proof. Its weight depends on the parties who witness it.

- **Adoption.** The full benefit needs changes at the issuer and, for the merchant-bound part, at processors. The base form is designed to start with one bank.

## 10. Licensing, pilots and NDA

**We are open to conversations** with banks, issuer processors, card networks, wallets, agent platforms and payment companies about this concept.

**What we offer:** non-exclusive licenses, or licenses limited to a field or a region; a first pilot in a bank's sandbox; and the full technical package, including the three applications, record formats, test benches and logs, under a non-disclosure agreement.

**Patent pending:** three U.S. applications filed in November and December 2026.

**Contact:** Benny Goldstein, [b@bennylabs.org](mailto:b@bennylabs.org). If you would like to see the rest, we are glad to sign an NDA and walk you through it.

## 11. Conclusion: the future of AI transactions through the banking system

Agents will make most routine payments soon, and that is good: people should not have to tap a phone to reorder milk. But every payment system needs a small number of moments when a person, and only a person, decides. As agents grow more capable, the approval that worked for a human at a keyboard stops proving what it used to prove, because the agent can sit right next to it.

Human Stamp keeps those moments meaningful. The bank switches the agent off before it asks, so the person's tap is truly the person's. It signs a receipt that says exactly what it did, no more. With the second part, the receipt stands on witnesses beyond the bank's own word. With the third, it travels with the money to the merchant, so a payment arrives with its proof attached. Banks remain the place where trust in money is settled; this design gives them a way to keep that role as the customers they serve begin to send software in their place.

We hope to test it next in a real bank's sandbox, with a partner who wants to be first.

## References

- Visa, "Visa Expands Agentic Ready to Help Scale Trusted AI Commerce Globally," press release, November 17, 2026 (corrected November 19). [investor.visa.com](https://investor.visa.com/news/news-details/2026/Visa-Expands-Agentic-Ready-to-Help-Scale-Trusted-AI-Commerce-Globally/default.aspx)

- Mastercard, press release on the launch of Agent Pay for Machines, June 10, 2026. [mastercard.com](https://www.mastercard.com/us/en/news-and-trends/press/2026/june/mastercard-launches-agent-pay-for-machines.html)

- Mastercard, "Verifiable Intent," 2026. [mastercard.com](https://www.mastercard.com/gb/en/news-and-trends/stories/2026/verifiable-intent.html)

- Mastercard, press release on new trust and intelligence services for agentic commerce, September 30, 2026. [mastercard.com](https://www.mastercard.com/nz/en/news-and-trends/press/2026/september/new-trust-and-intelligence-services.html)

- S. Parikh, Google, blog post on the Agent Payments Protocol (AP2) and the FIDO Alliance, April 28, 2026. [blog.google](https://blog.google/products-and-platforms/platforms/google-pay/agent-payments-protocol-fido-alliance/)

- FIS, press release on its AI transaction platform for banks, January 12, 2026. [fisglobal.com](https://www.fisglobal.com/about-us/media-room/press-release/2026/fis-launches-industry-first-ai-transaction-platform-to-help-banks-lead)

- Bank of America and five other banks, "Building Trust in Agentic Commerce," September 2026. [business.bofa.com](https://business.bofa.com/content/dam/flagship/gps/building-trust-in-agentic-commerce/building-trust-in-agentic-commerce.pdf)

- PYMNTS, article on how agentic payments redefine the authorized transaction, October 16, 2026. [pymnts.com](https://www.pymnts.com/news/artificial-intelligence/2026/agentic-payments-redefine-authorized-transaction/)

- Citi, perspective with Pam Habner, Head of U.S. Consumer Cards, on preparing for the agentic commerce era, December 2, 2026. [citigroup.com](https://www.citigroup.com/global/news/perspectives/2026/staying-ahead-with-customers-citi-head-of-us-consumer-cards-pam-habner-preparing-for-agentic-commerce-era)

- Skift, "Citi Says AI Companies Should Pay When Their Agents Book the Wrong Travel," November 11, 2026. [skift.com](https://skift.com/2026/11/11/citi-says-ai-companies-should-pay-when-their-agents-book-the-wrong-travel/)

- Fortune, article on American Express tools and purchase protection for AI-agent payments, April 14, 2026. [fortune.com](https://fortune.com/2026/04/14/american-express-ai-payments-developers-purchase-protection/)

- W3C, "Web Authentication: An API for accessing Public Key Credentials, Level 3." [w3.org/TR/webauthn-3](https://www.w3.org/TR/webauthn-3/)

- EMVCo, "EMV 3-D Secure." [emvco.com](https://www.emvco.com/emv-technologies/3-d-secure/)

- Commission Delegated Regulation (EU) 2018/389, regulatory technical standards for strong customer authentication, Article 5 (dynamic linking). [eur-lex.europa.eu](https://eur-lex.europa.eu/eli/reg_del/2018/389/oj)

- K. Greshake et al., "Not What You've Signed Up For: Compromising Real-World LLM-Integrated Applications with Indirect Prompt Injection," AISec 2023. [arxiv.org/abs/2302.12173](https://arxiv.org/abs/2302.12173)

- B. Laurie, A. Langley and E. Kasper, "Certificate Transparency," RFC 6962, 2013. [rfc-editor.org/rfc/rfc6962](https://www.rfc-editor.org/rfc/rfc6962)

- S. A. Crosby and D. S. Wallach, "Efficient Data Structures for Tamper-Evident Logging," USENIX Security 2009. [usenix.org](https://www.usenix.org/legacy/event/sec09/tech/full_papers/crosby.pdf)

## How to cite

B. Goldstein, "Human Stamp: Bank-Signed Proof That a Person, Not an AI Agent, Approved a Payment," Benny Labs Foundation working paper, December 2026.

**Disclosure.** Patent pending: three U.S. applications filed in November and December 2026. Available for license: [b@bennylabs.org](mailto:b@bennylabs.org). The author has a financial interest in this work. Company and product names are used only to describe the market; no company named here has endorsed, reviewed or supported this work. Quotations without a reference number are from the author's own patent applications.
