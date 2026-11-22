import type { Kind, Prompt } from "./prompts";

// Adults-only conversation cards about sex, desire, intimacy, and communication.
// Each card stands alone; names, boundaries, and intimate answers are always optional.
const packs: { kind: Kind; text: string }[] = [
  {
    kind: "truth",
    text: `
What makes a conversation about sex feel comfortable rather than awkward?
How important is sexual chemistry before you agree to a second date?
What have you got better at saying no to in bed?
When you both like each other, do you enjoy the build-up or a sudden surprise more?
What makes you feel desired without anyone saying anything explicit?
What do people often get wrong about your sex life?
How soon do you talk about what you both want from sex?
What's something you once thought was sexy that does nothing for you now?
What's the difference between being confident and trying too hard when someone flirts with you?
What matters more to you: someone understanding your desires or being curious enough to ask?
What's the most unexpectedly attractive thing an adult has said to you?
What would make you comfortable telling a partner that something is not working for you?
What's more attractive: confidence or being open about your feelings?
What kind of flirting makes you want to keep a conversation going all night?
How would you like someone to check you're okay when things get physical?
What do you wish a partner would ask you about sex?
Have you ever really fancied someone but wanted different things from sex?
What kind of hugs or kisses do you wish a partner gave you more often?
How does emotional trust change the way you experience physical attraction?
What would you want to know about a partner's sex life before getting serious?
What makes kissing feel meaningful rather than just exciting to you?
Would you rather be approached with obvious interest or slowly realise someone has been flirting?
What's a turn-off you used to ignore because the chemistry was good?
Do you like being able to laugh together during sex?
What's the best way someone has reacted when you said no?
What's a sex myth you believed before you had enough experience to question it?
Apart from fancying each other, what makes a sex life good?
Where would you feel relaxed on a romantic date?
Would you find it easy to start a chat about what you like in bed?
What's the difference between feeling wanted and feeling pressured, in your experience?
What's a small gesture that tells you someone is paying real attention to your comfort?
Would you rather have intense early chemistry or learn each other slowly over time?
What have you stopped pretending to want in bed?
What's something about your flirting style you would never put in a dating bio?
What would you want to discuss before spending your first night with someone?
How should a partner react if you change your mind about sex?
What attracts you to someone that your friends wouldn't guess?
What's a bedroom conversation that sounds awkward but can actually bring people closer?
How do you tell the difference between wanting someone and wanting their attention?
What makes a partner good at talking about sex, in your opinion?
`,
  },
  {
    kind: "dare",
    text: `
Describe your flirting style as a warning label on a bottle of perfume.
Compliment a willing adult player on their confidence or how they carry themselves.
Read “I saved you the last slice” as the most convincing flirt you can manage.
Pitch your ideal adults-only date night in three sentences.
Say one thing a partner could do to help you feel comfortable discussing sex.
Turn your biggest dating turn-off into a funny three-word slogan.
Demonstrate your “we're definitely flirting now” look, aimed at nobody in particular.
Make up a film title that sums up your love life.
Say a clear, confident sentence someone could use to ask for a kiss.
Write a dating-profile headline that says what you really like in someone.
Finish this sentence out loud: “I feel wanted when someone…”
Tell the other player which ordinary item you would choose for a romantic-evening advert and pitch it.
Say one way a partner can make hearing “not tonight” feel easy and respectful.
Describe your ideal first kiss as a weather report.
Say how you'd start a chat about what you both want in bed.
Show the difference between confident flirting and wildly overconfident flirting.
Make up a dating-app alert for someone who finally says what they mean.
Give a toast to something you've learned to say no to.
Make up a perfume name inspired by your most questionable adult crush.
Explain what chemistry feels like to you without using the words spark or butterflies.
Cast a willing player in a romantic film. Say which role suits them.
Say one thing you would want a new partner to ask rather than assume.
Sell us a magic power that tells you if your crush likes you back.
Invent an awards category for the most attractive personality trait.
Give the other player one honest sentence about what makes a kiss memorable to you.
Turn a very ordinary invitation to dinner into a convincingly flirty invitation.
Describe your dating confidence as a battery percentage, then defend the number.
Pretend you're reviewing an ex's texting skills. Keep it kind and don't name them.
Name three qualities that would make someone easy for you to feel close to.
Practise a kind, direct sentence for saying you want to take things more slowly.
Read a made-up calendar reminder as though it were a romantic secret.
Make up a date that starts awkwardly but ends with a real connection.
Give your dating-life era a chapter title and a one-sentence review.
Say a sentence you would love to hear from someone who is attracted to you.
Give a dramatic speech about why saying what you mean is attractive.
Describe a romantic surprise you would genuinely enjoy rather than merely photograph.
Say one compliment about your own attractiveness without turning it into a joke.
Give a name to that awkward chat about sex a couple keeps putting off.
Invent a completely overdramatic name for your approach to making the first move.
Say how you'd kindly ask a partner for more hugs or kisses.
`,
  },
  {
    kind: "never",
    text: `
Never have I ever had a consensual one-night stand.
Never have I ever dated someone mainly because the sexual chemistry was strong.
Never have I ever talked about our limits before a first hookup.
Never have I ever kissed an adult I had only met that evening.
Never have I ever been surprised by how attractive someone became after a good conversation.
Never have I ever changed my mind about sex and had someone respect it.
Never have I ever sent a flirty message and immediately put my phone face down.
Never have I ever practised asking someone out in the mirror.
Never have I ever realised a casual arrangement was no longer casual for me.
Never have I ever discovered that emotional safety made the chemistry stronger.
Never have I ever had a date end in a kiss I was still thinking about the next morning.
Never have I ever been more attracted to someone after they handled rejection kindly.
Never have I ever explained that wanting a hug didn't mean wanting sex.
Never have I ever planned a romantic evening that went nothing like the plan.
Never have I ever been turned off by someone being rude while trying to impress me.
Never have I ever had an unexpectedly honest conversation about sex on a date.
Never have I ever kissed a friend after both of us admitted there was attraction.
Never have I ever waited for someone to make a move they were waiting for me to make.
Never have I ever wanted more cuddles but felt shy about asking.
Never have I ever told a partner directly what helps me feel desired.
Never have I ever found someone’s voice more attractive than their photos.
Never have I ever enjoyed looking forward to a date more than the date itself.
Never have I ever felt relieved after admitting I wanted to slow things down.
Never have I ever laughed during a kiss and liked the person more afterwards.
Never have I ever flirted with another adult while insisting to my friends that I was not flirting.
Never have I ever stayed in a situationship longer than I intended because the attraction was strong.
Never have I ever made the first move after normally waiting for someone else.
Never have I ever talked honestly about wanting different things in bed.
Never have I ever changed the way I talk about sex after a partner listened without judging.
Never have I ever felt chemistry with someone who was completely outside my usual type.
Never have I ever mistaken a great kiss for a great match.
Never have I ever asked someone what kind of hugs and kisses they like.
Never have I ever felt more attractive because someone made me feel comfortable being myself.
Never have I ever left someone I fancied because they wanted things I wasn't okay with.
Never have I ever realised that being wanted was not enough to make a relationship good.
Never have I ever said I needed comfort after sex.
Never have I ever kept a flirtation going long after I knew we wanted different things.
Never have I ever talked about a problem in our sex life instead of ignoring it.
Never have I ever been surprised by how romantic a simple check-in could feel.
Never have I ever had to learn how to say what I wanted without apologising for wanting it.
`,
  },
  {
    kind: "likely",
    text: `
Who is most likely to make the first move and make it look effortless?
Who is most likely to turn a casual compliment into a whole evening of flirting?
Who is most likely to ask what you're okay with instead of guessing?
Who is most likely to be unexpectedly direct about what they want in a relationship?
Who is most likely to have a crush on someone because of their voice?
Who is most likely to find confidence more attractive than looks?
Who is most likely to plan a romantic evening down to the playlist?
Who is most likely to blush when someone means a compliment?
Who is most likely to talk about sex before the relationship gets serious?
Who is most likely to make a nervous first date feel comfortable?
Who is most likely to be bolder over text than in person?
Who is most likely to surprise a date by making the first move?
Who is most likely to leave someone they fancy because they can't talk things through?
Who is most likely to write an excellent flirty message and ask the group chat to approve it?
Who is most likely to fall for a person who makes them feel safe?
Who is most likely to turn a simple dinner invitation into something very romantic?
Who is most likely to notice you both like each other straight away?
Who is most likely to miss very obvious romantic tension?
Who is most likely to choose a slow build over an instant spark?
Who is most likely to remember a partner’s small preferences without being reminded?
Who is most likely to make talking about sex feel normal rather than awkward?
Who is most likely to flirt accidentally while trying to give helpful directions?
Who is most likely to have excellent taste in romantic date locations?
Who is most likely to say exactly how they like to be cuddled?
Who is most likely to handle someone changing their mind with genuine kindness?
Who is most likely to be unexpectedly sentimental after acting very casual?
Who is most likely to admit an adult crush before the other person has even asked?
Who is most likely to value a good kiss more than an impressive first date?
Who is most likely to talk themselves out of asking out an adult who clearly likes them?
Who is most likely to know that great attraction doesn't automatically mean a good relationship?
Who is most likely to turn a romantic disaster into a very funny story?
Who is most likely to give surprisingly good advice about sex?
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
Fancy each other more after long chats|Know you both fancy each other in the first minute
Be the person who asks for a kiss|Be the person who gets asked
A last-minute romantic evening|An evening planned around both your favourite things
A partner who says how much they want you|A partner who shows love through little acts
Have a personal chat before your first kiss|Have a first kiss that leads to a personal chat
Know that someone finds you attractive|Know exactly what they find attractive about you
Be with someone who talks easily about their desires|Be with someone who asks carefully about yours
A playful, flirty connection|A calm connection with a very private romantic side
Have chemistry everyone can see|Have chemistry only the two of you understand
Be admired from across the room|Be approached with clear, respectful interest
A partner who loves giving hugs and kisses|A partner who learns what makes you feel loved
Talk about what you want in bed early|Talk about what you want from dating early
A first date that ends in a great kiss|A first date that ends with both of you wanting to keep talking
Be good at recognising attraction|Be good at asking about it without overthinking
A big romantic surprise|A small act that shows they understand you
Lose interest when the flirting becomes a performance|Lose interest when nobody is willing to be direct
Ask for more cuddles|Have someone notice you need a cuddle before you do
A romantic night without phones|A whole weekend without any plans
A partner who asks what you're okay with|A partner who says what they're okay with
Feel desired because of how you look|Feel desired because of how you make someone feel
Someone who makes you laugh when you're shy|Someone you can enjoy sitting quietly with
Fancy each other but show love differently|Show love the same way but fancy each other slowly
Be the confident flirt|Be the person who makes the confident flirt lose their words
An honest conversation about a turn-off|An honest conversation about a desire you've never mentioned
Make a move face to face|Send a text saying you like them
Have a romantic night with perfect atmosphere|Have an imperfect night with the right person
Talk about what you like in bed before dating|Get to know each other's likes slowly
A partner who asks what helps you feel comfortable|A partner who checks in when your mood changes
Be praised for your confidence|Be loved for being open about your feelings
Be kissed by someone who asked you clearly|Be the one to ask someone you have wanted to kiss
An intense flirtation that stays a good memory|A quieter attraction that becomes part of your everyday life
A partner who takes no calmly|A partner who can say what they need
Someone who's naturally romantic|Someone who listens and learns what you like
Be someone’s unexpected adult crush|Be the person they have quietly liked for years
A relationship where you keep learning about each other|A relationship where you know each other inside out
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
