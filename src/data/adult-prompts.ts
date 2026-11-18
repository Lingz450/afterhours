import type { Kind, Prompt } from "./prompts";

// Adults-only conversation cards about sex, desire, intimacy, and communication.
// Each card stands alone; names, boundaries, and intimate answers are always optional.
const packs: { kind: Kind; text: string }[] = [
  {
    kind: "truth",
    text: `
What makes a conversation about sex feel comfortable rather than awkward?
How important is sexual chemistry before you agree to a second date?
What is a bedroom boundary you have become better at communicating?
Are you more drawn to anticipation or spontaneity when attraction is mutual?
What makes you feel desired without anyone saying anything explicit?
What is a sex-related assumption people make about you that is usually wrong?
How soon do you prefer to discuss sexual compatibility with someone you are dating?
What is something you once thought was sexy that does nothing for you now?
What is the difference between being confident and trying too hard when someone flirts with you?
What matters more to you: someone understanding your desires or being curious enough to ask?
What is the most unexpectedly attractive thing an adult has said to you?
What would make you comfortable telling a partner that something is not working for you?
Do you find confidence or vulnerability more attractive when someone first shows interest?
What kind of flirting makes you want to keep a conversation going all night?
How do you like someone to check that you are comfortable as things become more intimate?
What is a question about intimacy you wish people would ask more directly?
Have you ever had great attraction but completely different expectations about sex?
What is one thing you want a partner to understand about your need for affection?
How does emotional trust change the way you experience physical attraction?
What is a sexual compatibility conversation you would rather have before becoming serious?
What makes kissing feel meaningful rather than just exciting to you?
Would you rather be approached with obvious interest or slowly realise someone has been flirting?
What is a turn-off you used to ignore because the chemistry was good?
How important is being able to laugh together during an intimate moment?
What is the most attractive way someone has responded to one of your boundaries?
What is a sex myth you believed before you had enough experience to question it?
What does a satisfying intimate relationship need beyond attraction, for you?
What is a romantic setting that makes you feel relaxed instead of self-conscious?
How comfortable are you with initiating a conversation about what you want sexually?
What is the difference between feeling wanted and feeling pressured, in your experience?
What is a small gesture that tells you someone is paying real attention to your comfort?
Would you rather have intense early chemistry or learn each other slowly over time?
What is a sexual expectation you are glad you stopped pretending to have?
What is something about your flirting style you would never put in a dating bio?
What would you want to discuss before spending your first night with someone?
How do you want a partner to respond when you change your mind about intimacy?
What part of attraction do your friends underestimate about you?
What is a bedroom conversation that sounds awkward but can actually bring people closer?
How do you tell the difference between wanting someone and wanting their attention?
What makes a partner good at talking about sex, in your opinion?
`,
  },
  {
    kind: "dare",
    text: `
Describe your flirting style as a warning label on a bottle of perfume.
Give a willing adult player a compliment about their presence or confidence.
Read “I saved you the last slice” as the most convincing flirt you can manage.
Pitch your ideal adults-only date night in three sentences.
Say one thing a partner could do to help you feel comfortable discussing sex.
Turn your biggest dating turn-off into a funny three-word slogan.
Demonstrate your “we are definitely flirting now” look, aimed at nobody in particular.
Describe your romantic energy using the title of a completely fictional film.
Say a clear, confident sentence someone could use to ask for a kiss.
Give your fictional dating profile an honest headline about what attracts you.
Finish this sentence out loud: “I feel wanted when someone…”
Tell the room which ordinary item you would choose for a romantic-evening advert and pitch it.
Say one way a partner can make hearing “not tonight” feel easy and respectful.
Describe your ideal first kiss as a weather report.
Give a fictional character advice on starting a conversation about sexual compatibility.
Show the difference between confident flirting and wildly overconfident flirting.
Invent a dating-app notification for someone who is actually communicating clearly.
Give a toast to the boundary you are most glad you learned to set.
Make up a perfume name inspired by your most questionable adult crush.
Explain what chemistry feels like to you without using the words spark or butterflies.
Give a willing adult player a fictional rom-com role and explain your casting choice.
Say one thing you would want a new partner to ask rather than assume.
Pitch an advert for the ability to recognise when attraction is mutual.
Invent an awards category for the most attractive personality trait.
Give the room one honest sentence about what makes a kiss memorable to you.
Turn a very ordinary invitation to dinner into a convincingly flirty invitation.
Describe your dating confidence as a battery percentage, then defend the number.
Give an imaginary ex a tasteful review of their communication skills.
Name three qualities that would make someone easy for you to feel close to.
Practise a kind, direct sentence for saying you want to take things more slowly.
Read a made-up calendar reminder as though it were a romantic secret.
Describe a fictional first date that begins awkwardly and becomes unexpectedly intimate.
Give your dating-life era a chapter title and a one-sentence review.
Say a sentence you would love to hear from someone who is attracted to you.
Make a theatrical case for why clear communication is attractive.
Describe a romantic surprise you would genuinely enjoy rather than merely photograph.
Say one compliment about your own attractiveness without turning it into a joke.
Give a fictional couple a title for the conversation they have been avoiding about intimacy.
Invent a completely overdramatic name for your approach to making the first move.
Share one respectful way you would let someone know you wanted more affection.
`,
  },
  {
    kind: "never",
    text: `
Never have I ever had a consensual one-night stand.
Never have I ever dated someone mainly because the sexual chemistry was strong.
Never have I ever discussed sexual boundaries before a first hookup.
Never have I ever kissed an adult I had only met that evening.
Never have I ever been surprised by how attractive someone became after a good conversation.
Never have I ever changed my mind about intimacy and felt genuinely respected for it.
Never have I ever sent a flirty message and immediately put my phone face down.
Never have I ever practised asking someone out in the mirror.
Never have I ever realised a casual arrangement was no longer casual for me.
Never have I ever discovered that emotional safety made the chemistry stronger.
Never have I ever had a date end in a kiss I was still thinking about the next morning.
Never have I ever been more attracted to someone after they handled rejection kindly.
Never have I ever had to explain that affection and sex are not always the same need.
Never have I ever planned a romantic evening that went nothing like the plan.
Never have I ever been turned off by someone being rude while trying to impress me.
Never have I ever had an unexpectedly honest conversation about sex on a date.
Never have I ever kissed a friend after both of us admitted there was attraction.
Never have I ever waited for someone to make a move they were waiting for me to make.
Never have I ever wanted more affection but worried that asking would sound needy.
Never have I ever told a partner directly what helps me feel desired.
Never have I ever found someone’s voice more attractive than their photos.
Never have I ever realised I liked anticipation more than the actual date.
Never have I ever felt relieved after admitting I wanted to slow things down.
Never have I ever laughed during a kiss and liked the person more afterwards.
Never have I ever flirted with another adult while insisting to my friends that I was not flirting.
Never have I ever stayed in a situationship longer than I intended because the attraction was strong.
Never have I ever made the first move after normally waiting for someone else.
Never have I ever had a grown-up conversation about mismatched sexual expectations.
Never have I ever changed the way I talk about sex after a partner listened without judging.
Never have I ever felt chemistry with someone who was completely outside my usual type.
Never have I ever mistaken a great kiss for a great match.
Never have I ever asked someone what kind of affection they actually enjoy.
Never have I ever felt more attractive because someone made me feel comfortable being myself.
Never have I ever walked away from strong attraction because our boundaries did not match.
Never have I ever realised that being wanted was not enough to make a relationship good.
Never have I ever admitted that I needed reassurance after an intimate moment.
Never have I ever kept a flirtation going long after I knew we wanted different things.
Never have I ever chosen an honest sexual-compatibility conversation over pretending everything was fine.
Never have I ever been surprised by how romantic a simple check-in could feel.
Never have I ever had to learn how to say what I wanted without apologising for wanting it.
`,
  },
  {
    kind: "likely",
    text: `
Who is most likely to make the first move and make it look effortless?
Who is most likely to turn a casual compliment into a whole evening of flirting?
Who is most likely to ask about boundaries before making assumptions?
Who is most likely to be unexpectedly direct about what they want in a relationship?
Who is most likely to have a crush on someone because of their voice?
Who is most likely to find confidence more attractive than looks?
Who is most likely to plan a romantic evening down to the playlist?
Who is most likely to blush at a genuinely sincere compliment?
Who is most likely to bring up sexual compatibility before things get serious?
Who is most likely to make a nervous first date feel comfortable?
Who is most likely to be bolder over text than in person?
Who is most likely to surprise a date by making the first move?
Who is most likely to turn down good chemistry because the communication is poor?
Who is most likely to write an excellent flirty message and ask the group chat to approve it?
Who is most likely to fall for a person who makes them feel safe?
Who is most likely to turn a simple dinner invitation into something very romantic?
Who is most likely to notice immediately when interest is mutual?
Who is most likely to miss very obvious romantic tension?
Who is most likely to choose a slow build over an instant spark?
Who is most likely to remember a partner’s small preferences without being reminded?
Who is most likely to make talking about sex feel normal rather than awkward?
Who is most likely to flirt accidentally while trying to give helpful directions?
Who is most likely to have excellent taste in romantic date locations?
Who is most likely to say exactly what kind of affection they need?
Who is most likely to handle someone changing their mind with genuine kindness?
Who is most likely to be unexpectedly sentimental after acting very casual?
Who is most likely to admit an adult crush before the group has even asked?
Who is most likely to value a good kiss more than an impressive first date?
Who is most likely to talk themselves out of asking out an adult who clearly likes them?
Who is most likely to know that great attraction does not automatically mean a good relationship?
Who is most likely to turn a romantic disaster into a very funny story?
Who is most likely to have a surprisingly thoughtful answer about intimacy?
Who is most likely to ask a partner a direct question instead of trying to read their mind?
Who is most likely to be disarmed by someone remembering a tiny detail?
Who is most likely to have an irresistible way of saying someone’s name?
Who is most likely to take the longest to decide that a date has turned into a romance?
Who is most likely to make a partner feel appreciated on an ordinary day?
Who is most likely to end a confusing flirtation with one very clear conversation?
Who is most likely to believe that a good sense of humour is part of sexual chemistry?
Who is most likely to send a message that makes someone put their phone down and smile?
`,
  },
  {
    kind: "rather",
    text: `
A first kiss you both saw coming|A first kiss after someone finally asks directly
Great sexual chemistry with awkward conversation|Excellent conversation while attraction develops slowly
A partner who starts honest conversations about sex|A partner who makes your questions feel easy to ask
An openly flirty first date|A first date with quiet but unmistakable tension
Someone who makes you feel irresistible|Someone who makes you feel completely at ease
Build attraction through long conversations|Recognise mutual attraction in the first minute
Be the person who asks for a kiss|Be the person who gets asked
A spontaneous romantic evening|An evening planned around exactly what you both enjoy
A partner who expresses desire with words|A partner who expresses affection through thoughtful gestures
Have an intimate conversation before the first kiss|Have the first kiss open up an intimate conversation
Know that someone finds you attractive|Know exactly what they find attractive about you
Be with someone who talks easily about their desires|Be with someone who asks carefully about yours
A playful, flirty connection|A calm connection with a very private romantic side
Have chemistry everyone can see|Have chemistry only the two of you understand
Be admired from across the room|Be approached with clear, respectful interest
Have a partner who is naturally affectionate|Have a partner who learns your particular ways of feeling loved
Talk about sexual expectations early|Talk about relationship expectations early
A first date that ends in a great kiss|A first date that ends with both of you wanting to keep talking
Be good at recognising attraction|Be good at asking about it without overthinking
An elaborate romantic gesture|A small gesture that shows someone understands what you need
Lose interest when the flirting becomes a performance|Lose interest when nobody is willing to be direct
Say you want more affection|Have someone ask before you realise you need it
An intimate evening with no phones|A whole weekend with no pressure to make plans
Have a partner who is curious about your boundaries|Have a partner who is clear about their own
Feel desired because of how you look|Feel desired because of how you make someone feel
Be with someone who makes you laugh when you feel awkward|Be with someone who makes silence feel intimate
Have strong attraction and different ways of showing affection|Have matching ways of showing affection and attraction that grows
Be the confident flirt|Be the person who makes the confident flirt lose their words
An honest conversation about a turn-off|An honest conversation about a desire you have never mentioned
Make the first move in person|Send the message that makes your intentions clear
Have a romantic night with perfect atmosphere|Have an imperfect night with the right person
Know whether your sexual expectations match before dating|Discover them through patient, honest conversations
A partner who asks what helps you feel comfortable|A partner who checks in when your mood changes
Have someone compliment your confidence|Have someone appreciate your vulnerability
Be kissed by someone who asked you clearly|Be the one to ask someone you have wanted to kiss
An intense flirtation that stays a good memory|A quieter attraction that becomes part of your everyday life
Have a partner who can hear a boundary without taking it personally|Have a partner who can admit a need without feeling embarrassed
Choose someone with excellent romantic instincts|Choose someone who listens and learns what works for you
Be someone’s unexpected adult crush|Be the person they have quietly liked for years
An intimate relationship built on curiosity|An intimate relationship built on comfortable familiarity
`,
  },
];

export const adultPrompts: Prompt[] = packs.flatMap((pack, p) =>
  pack.text
    .trim()
    .split("\n")
    .map((text, i) => ({
      id: `adult-${p}-${i}`,
      kind: pack.kind,
      heat: "afterdark",
      adult: true,
      deep: true,
      text: pack.kind === "rather" ? "Would you rather…" : text.trim(),
      ...(pack.kind === "rather"
        ? { options: text.trim().split("|") as [string, string] }
        : {}),
    })),
);
