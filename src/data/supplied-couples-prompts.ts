import type { Kind, Prompt } from "./prompts";

// Edited from the user's supplied November 19 lists, not a newly scraped pack.
// The same supplied topics are reformatted for each game. Dares use text/voice.
const packs: [Kind, string][] = [
  [
    "truth",
    `
What's your biggest sexual turn-off?
What's the biggest age gap you've had with an adult sexual partner?
Does a partner's size matter to you?
What made your worst sexual experience disappointing? No names needed.
Have you ever faked an orgasm with a partner?
Have you ever been caught having sex?
Which sex position do you like best, and why?
Which sex position haven't you tried but are curious about?
What's your most embarrassing moment during sex?
What's the most unusual place you've had sex?
Have you ever recorded a sex video with a partner?
What's your biggest sexual turn-on?
Is there a fetish you'd be comfortable sharing?
Do you prefer a quiet partner or a noisy partner in bed?
Which song would you choose for a night in the bedroom?
How many one-night stands have you had as an adult?
Do you prefer oral sex or penetrative sex?
How high would you rate your sex drive?
How often do you masturbate?
What do you usually fantasise about when you masturbate?
Do you enjoy watching porn?
Would you want to watch porn with your partner?
Do you like the idea of being tied up or tying up your partner?
Which part of your partner's body do you find most attractive?
What's your favourite way to be touched?
What's a role-play fantasy you'd like to talk about?
What's one thing on your sexual wish list?
What does good sex mean to you?
What do you think about BDSM?
How do you feel about using sex toys?
Do you like spanking or the idea of it?
Do you enjoy anal sex, or are you curious about it?
Which position is most likely to make you orgasm?
What kind of foreplay do you enjoy most?
Which part of your body gets the most compliments?
Have you had a sex dream about your partner?
How many exes' numbers are still saved on your phone?
Have you ever regretted sleeping with someone straight afterwards?
What's something you've wanted your partner to do in bed but haven't asked for?
Which sexual memory with your partner would you choose to relive?
`,
  ],
  [
    "dare",
    `
Tell your partner one of your biggest turn-ons.
Tell your partner one sexual turn-off you'd want them to know.
Name your favourite sex position and say why you like it.
Name a song you'd put on for a private night together.
Finish this sentence: "Good sex means..."
Share one bedroom secret you're happy to talk about.
Say whether you've ever faked an orgasm. You can pass.
Choose: lights on or lights off. Give your reason.
Name three things from your sexual wish list, without acting them out.
Try your cheesiest pickup line on your partner.
Make up a short rap about your relationship.
Sing a few lines of a romantic song to your partner.
Send a flirty voice note in this room.
Describe an outfit you'd like your partner to wear on a private date.
Use only emojis to show that you're flirting with your partner.
Share an awkward adult sex story you're comfortable telling.
Name one kink you're comfortable discussing with your partner.
Sum up a sexual fantasy in a few words, if you want to share it.
Tell your partner which part of their body you like most.
Name a part of your body you enjoy receiving compliments about.
Say what kind of porn you last watched, without opening or sharing it.
Name a role-play idea from your own wish list.
Pretend you're meeting your partner for the first time and ask them out.
Choose morning sex or evening sex and explain your choice.
Say whether you'd rather take the lead or let your partner lead.
Explain what sexual chemistry means to you in one sentence.
Name your favourite kind of foreplay without demonstrating it.
Tell your partner one everyday thing that turns you on.
Say how many one-night stands you've had as an adult, if you want to answer.
Tell your partner how you like to be kissed.
Choose sexting or phone sex, and say which suits you better.
Say whether the idea of being tied up interests you. No action needed.
Tell the story of an adult one-night stand you're willing to discuss. No names needed.
Name a sex toy you're curious about, without using or buying anything.
Rate your sex drive from one to ten.
Tell your partner one thing you'd like to ask for in bed.
Share a sexual memory of the two of you you'd like to relive.
Say whether you prefer a quiet or a noisy partner in bed.
Name a sex position you're curious about trying. No demonstration needed.
Describe your weirdest adult sex dream, only if you're happy to share it.
`,
  ],
  [
    "never",
    `
Never have I ever sent a sext to the wrong adult.
Never have I ever faked an orgasm with a partner.
Never have I ever been interrupted while having sex.
Never have I ever recorded a sex video with a partner.
Never have I ever regretted an adult one-night stand the next day.
Never have I ever kept an ex's number saved after a breakup.
Never have I ever slept with an adult coworker.
Never have I ever had an adult one-night stand.
Never have I ever had a sex dream about my current partner.
Never have I ever been surprised by something someone said during sex.
Never have I ever said something embarrassing during sex.
Never have I ever broken a bed during sex.
Never have I ever fallen asleep during sex.
Never have I ever been injured during sex.
Never have I ever visited a sex club.
Never have I ever been to a strip club.
Never have I ever watched porn with a partner.
Never have I ever talked to a partner about using a sex toy.
Never have I ever shared a sexual fantasy with a partner.
Never have I ever talked about a fetish with a partner.
Never have I ever tried sexual role-play with an adult partner.
Never have I ever discussed BDSM with a partner.
Never have I ever been curious about being tied up during sex.
Never have I ever admitted to enjoying spanking.
Never have I ever tried anal sex as an adult.
Never have I ever admitted which sex position I enjoy most.
Never have I ever asked a partner to try a different sex position.
Never have I ever admitted preferring oral sex to penetration.
Never have I ever asked a partner for more foreplay.
Never have I ever talked about masturbation with a partner.
Never have I ever admitted how often I masturbate.
Never have I ever told a partner what I fantasise about.
Never have I ever had phone sex with an adult partner.
Never have I ever used emojis to flirt sexually with an adult partner.
Never have I ever sent a flirty voice note to an adult partner.
Never have I ever realised I prefer morning sex.
Never have I ever said I'd rather have the lights off during sex.
Never have I ever told a partner that size mattered to me.
Never have I ever shared an adult sexual experience I wished I could relive.
Never have I ever admitted to an unexpectedly high sex drive.
`,
  ],
  [
    "likely",
    `
Who is most likely to accidentally send a sext to the wrong adult?
Who is most likely to have a bigger age gap in their adult dating history?
Who is most likely to have a strong opinion about whether size matters?
Who is most likely to admit they once faked an orgasm?
Who is most likely to have an embarrassing story about being caught having sex?
Who is most likely to stick with one favourite sex position?
Who is most likely to be curious about a sex position they haven't tried?
Who is most likely to laugh while telling an awkward sex story?
Who is most likely to have had sex somewhere unusual?
Who is most likely to bring up recording a private sex video?
Who is most likely to openly name their biggest turn-on?
Who is most likely to admit an unusual turn-off?
Who is most likely to be comfortable talking about a fetish?
Who is most likely to prefer a noisy partner in bed?
Who is most likely to make a bedroom playlist?
Who is most likely to have a one-night-stand story to share?
Who is most likely to prefer oral sex over penetration?
Who is most likely to have the higher sex drive?
Who is most likely to talk openly about masturbation?
Who is most likely to share a sexual fantasy first?
Who is most likely to suggest watching porn together?
Who is most likely to be curious about being tied up?
Who is most likely to compliment a partner's body first?
Who is most likely to clearly say how they like being touched?
Who is most likely to suggest sexual role-play?
Who is most likely to have a longer sexual wish list?
Who is most likely to ask what being good in bed means to their partner?
Who is most likely to bring up BDSM in a conversation?
Who is most likely to be curious about using a sex toy?
Who is most likely to admit they enjoy spanking?
Who is most likely to be curious about anal sex?
Who is most likely to say exactly which position helps them orgasm?
Who is most likely to ask for more foreplay?
Who is most likely to remember an adult sex dream in detail?
Who is most likely to still have several exes' numbers saved?
Who is most likely to admit they regretted a hookup immediately?
Who is most likely to make the first move by voice note?
Who is most likely to prefer sex in the morning?
Who is most likely to insist on keeping the lights off?
Who is most likely to confess that an everyday thing turns them on?
`,
  ],
  [
    "rather",
    `
Sex with the lights on|Sex with the lights off
Morning sex|Evening sex
Take the lead during sex|Let your partner take the lead
Oral sex|Penetrative sex
Average sex every day|Amazing sex once a month
A partner with little sexual experience|A partner with lots of sexual experience
Sexting|Phone sex
Watch porn alone|Watch porn with your partner
Talk about your biggest turn-on|Talk about your biggest turn-off
Share a sexual fantasy|Share an unusual turn-on
Stick with your favourite sex position|Try a position you've been curious about
Talk about a fetish|Talk about a sexual wish list
A quiet partner in bed|A noisy partner in bed
Choose the bedroom music|Let your partner choose it
Talk about your best sexual memory|Talk about your most awkward sexual memory
Say how often you masturbate|Say what you fantasise about
Be the one who makes the first move|Have your partner make the first move
Tell your partner how you like being kissed|Ask how they like being kissed
Talk about being tied up|Talk about tying up your partner
Discuss sex toys|Discuss role-play
Talk about spanking|Talk about BDSM
Tell a one-night-stand story|Tell an awkward date story
Admit you've faked an orgasm|Admit you've regretted a hookup
Talk about an adult sex dream|Talk about a sexual fantasy while awake
Say what you think makes someone good in bed|Ask what your partner thinks makes someone good in bed
Talk about which position helps you orgasm|Talk about your favourite foreplay
Say which part of your partner's body you like most|Hear which part of yours they like most
Discuss your sexual wish list|Discuss a sexual experience you'd relive
A flirty text in this room|A flirty voice note in this room
Try your cheesiest pickup line|Hear your partner's cheesiest pickup line
Sing a romantic song to your partner|Make up a rap about your relationship
Talk about a large adult age gap you've had|Talk about exes whose numbers you've kept
Admit an awkward moment during sex|Admit an awkward moment while flirting
Say whether size matters to you|Say whether experience matters to you
Ask about your partner's sex drive|Share how you'd rate your own sex drive
Talk about anal sex|Talk about oral sex
Say where you've had sex that felt unusual|Say where you'd want a private night together
Share a sexual question you've avoided asking|Answer a sexual question you've avoided answering
Tell your partner something you'd like in bed|Ask what they've wanted to tell you about bed
Talk about a turn-on that surprised you|Talk about a turn-off your partner might not expect
`,
  ],
];

export const suppliedCouplesPrompts: Prompt[] = packs.flatMap(([kind, text]) =>
  text
    .trim()
    .split("\n")
    .map((raw, index) => {
      const line = raw.trim();
      return {
        id: `couples-20261119-${kind}-${String(index + 1).padStart(3, "0")}`,
        kind,
        heat: "afterdark",
        adult: true,
        deep: true,
        spicy: true,
        text: kind === "rather" ? "Would you rather…" : line,
        ...(kind === "rather"
          ? { options: line.split("|") as [string, string] }
          : {}),
      };
    }),
);
