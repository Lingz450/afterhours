import type { Kind, Prompt } from "./prompts";

// Original release collection. Each line is an individually authored card.
// Intimate subjects are conversation prompts; dares never require contact.
const packs: { kind: Kind; deep: boolean; text: string }[] = [
  {
    kind: "truth",
    deep: true,
    text: `
What's your most ridiculous reason for finding someone attractive?
Have you ever confused excellent kissing with an excellent relationship?
Which part of your dating history would make your friends demand a group meeting?
What did your first grown-up relationship teach you about sex?
What's a compliment that would still make you blush tomorrow?
Have you ever deliberately dressed for one particular person at a party?
What makes a voice attractive to you?
How much does someone's scent affect whether you want to kiss them?
What's your clearest sign that a date is going well?
Have you ever stayed up all night talking to someone you wanted to kiss?
What's your most obvious giveaway when you have a crush?
Which of your flirting attempts deserved a second take?
What romantic cliché secretly works on you?
Have you ever been more attracted to someone after an argument was resolved well?
What's one thing you find attractive that your friends don't understand?
Would you admit to a crush if you knew you would never see them again?
How do you feel about a partner asking you directly what feels good?
What's a surprisingly ordinary thing that puts you in a romantic mood?
Have you ever gone on a date just to find out whether the tension was real?
What do you wish your younger adult self knew about sexual confidence?
What does your ideal first morning together look like?
Have you ever had chemistry with someone whose lifestyle was completely wrong for you?
What's the biggest difference between your public confidence and your dating confidence?
What kind of eye contact makes you forget your sentence?
Have you ever pretended not to notice someone checking you out?
What's the difference between a good flirt and a good partner?
What's the least glamorous thing you want to feel comfortable doing around a partner?
How do you prefer someone to tell you they're attracted to you?
What made your most memorable kiss memorable, without naming anyone?
Have you ever planned an entire outfit around a possible kiss?
What would your exes agree is your strongest romantic quality?
What makes a slow build feel exciting instead of frustrating?
What's a date-night detail you care about more than you admit?
Have you ever enjoyed the build-up more than the actual date?
What's something you would only put in a brutally honest dating profile?
What would you want to hear after an awkward moment in bed?
What's an attraction you didn't see coming?
Which tiny act of confidence makes someone instantly more appealing?
Have you ever replayed a flirty voice note more than once?
What part of a romantic weekend would you plan first?
What's your honest opinion of making the first move by text?
Have you ever felt jealous before you had any right to be?
What's a romantic deal-breaker you learned the slow way?
How much does someone's sense of humour affect your desire for them?
What do you like about being pursued, and when does it stop being fun?
Have you ever had a crush on someone because of how they treated a stranger?
What's a question about sex you would feel comfortable answering anonymously?
What's your favourite way to be close without having sex?
How would you ask for more hugs without making your partner feel blamed?
Have you ever missed someone's touch more than their conversation?
What's a flirty message you would regret letting your boss read?
How do you decide whether to kiss someone at the end of a first date?
What's your least convincing attempt to act casual around someone attractive?
Have you ever chosen the seat next to someone on purpose and pretended it was random?
What helps you feel comfortable being naked around a partner?
What's something you wish people understood about mismatched sex drives?
What conversation would you want before trying something new with a partner?
How would you respond if a partner said they needed a slower pace?
What can porn make people wrongly expect from sex?
What's a good question for a partner to ask after sex?
Have you ever wanted a second date mainly because the first goodbye was so good?
Does sleeping well beside someone matter when choosing a partner?
What would make you comfortable admitting that you lack experience with something?
What's a personal preference you used to present as a universal rule?
Have you ever found someone's laugh unexpectedly sexy?
What's the best part of being someone's established crush?
Would you plan time for sex when life gets busy?
What's a compliment about your body you would actually believe?
Have you ever ended a flirtation because the mystery disappeared?
What would you want a partner to know about how stress affects your desire?
How do you separate wanting to be desirable from wanting a particular person?
What's your most romantic memory that didn't involve a kiss?
Have you ever hidden a dating app notification from the person you were hoping would text?
What's something a date could say that would make you stop performing and relax?
How does knowing someone likes you change how attractive you find them?
Would you talk about sexual health before sleeping together?
Have you ever waited too long to say you wanted a relationship?
How would you start the "are we seeing other people?" chat?
What's a romantic risk you're glad you took as an adult?
Have you ever flirted well with someone you didn't get along with?
What's the difference between keeping romance private and keeping someone a secret?
What do you consider a thoughtful goodbye after spending the night together?
Have you ever mistaken nervousness for lack of interest?
What's a romantic habit you inherited from films and later abandoned?
How much personal space do you need even when you're very attracted to someone?
What would help you feel wanted during a long-distance relationship?
Have you ever reread an old conversation just to feel the chemistry again?
What's the most charming way someone has admitted they were nervous around you?
How would you explain your approach to romance to someone with the opposite approach?
What would make you trust that someone values you beyond physical attraction?
Have you ever regretted sending a message but loved the reply?
What's your favourite part of getting ready for a date?
What's one thing people confuse with sexual confidence?
What should a partner do if something interrupts sex?
Have you ever discovered a new side of yourself while dating someone?
What's a romantic compliment that sounds small but means a lot?
Would you find it easy to ask for cuddles without sex?
What would you want someone to know before sharing your bed?
Have you ever changed your mind about a person after seeing how they handled rejection?
What does feeling attractive have to do with feeling understood, for you?
How do you prefer a partner to start a difficult conversation about your sex life?
Have you ever had a romance that existed almost entirely in your imagination?
What's your honest reaction when someone remembers a tiny detail from your first date?
What's something about your relationship with your body that has improved with age?
Should partners delete private photos of each other after a breakup?
What would your ideal partner understand about your need for privacy?
Have you ever felt more confident on a date because you knew you could leave?
What makes a good partner that you only noticed after dating someone without it?
What would you want to hear if you told a partner you were feeling insecure?
Do you still want to cuddle when you feel upset with a partner?
Have you ever realised a supposed crush was really admiration?
What's one thing you enjoy about romance that has nothing to do with being chosen?
How would you tell a partner that a joke about your body hurt your feelings?
What's a dating rule you would happily break for the right circumstances?
Have you ever felt chemistry fade after a conversation about values?
What helps you relax and enjoy being close to someone?
Would you ask for comfort or hope your partner notices you need it?
What would you like a partner to do when you're too tired for a romantic plan?
Have you ever had a romantic friendship that neither of you knew how to name?
What's one opinion about sex that you have become less judgmental about?
How would you want to handle it if your desire changed during a long relationship?
What's a romantic moment you remember mainly because of the music?
Have you ever been disappointed that someone was less flirty in person than online?
How should a caring lover treat you outside the bedroom?
What's something you would ask a date if embarrassment were temporarily switched off?
Do you prefer hugs and kisses in public or in private?
Have you ever looked forward to a goodnight message more than the actual date?
What would make you comfortable telling someone exactly how you want to be loved?
What are you still unsure you want from a relationship?
What's one thing about your love life that you're keeping just for yourself tonight?
`,
  },
  {
    kind: "never",
    deep: false,
    text: `
Never have I ever searched for someone's star sign after a first date.
Never have I ever muted a crush's stories because I was checking them too much.
Never have I ever practised a casual hello before seeing someone I liked.
Never have I ever pretended a flirty message was meant for someone else.
Never have I ever taken the long route just to walk past someone attractive.
Never have I ever saved a restaurant for a date I had not been asked on yet.
Never have I ever put on perfume before a video call.
Never have I ever watched a film mainly because my crush recommended it.
Never have I ever checked whether a date had read my message while sitting with friends.
Never have I ever changed my dating app location before arriving on holiday.
Never have I ever made a playlist for a person who never heard it.
Never have I ever had a date rescued by an unexpectedly good kiss.
Never have I ever been on a date that felt more like a job interview.
Never have I ever sent a screenshot to friends and asked what a full stop meant.
Never have I ever deleted a flirty draft because it sounded like someone else's personality.
Never have I ever pretended not to know a crush's surname.
Never have I ever had a favourite photo of someone who was not my partner.
Never have I ever fallen for someone's voice before seeing their face.
Never have I ever joined a hobby partly because an attractive person did it.
Never have I ever checked my reflection immediately after spotting someone attractive.
Never have I ever been caught smiling at a message I wouldn't read aloud.
Never have I ever invented an excuse to stay at a party a little longer.
Never have I ever regretted giving a person one more chance because they were attractive.
Never have I ever had better chemistry during the walk home than during the date.
Never have I ever gone to sleep wearing a partner's T-shirt.
Never have I ever had a crush on someone's mannerisms.
Never have I ever found an accent more distracting than the actual conversation.
Never have I ever rehearsed how to ask someone out and then said something completely different.
Never have I ever sent a message just to move myself back to the top of someone's inbox.
Never have I ever left a date wondering whether either of us knew it was a date.
Never have I ever kissed someone and immediately understood the hype.
Never have I ever been so nervous about a kiss that I talked through the opportunity.
Never have I ever had a romantic dream about someone I thought was just a friend.
Never have I ever changed my phone wallpaper before showing a date something.
Never have I ever made the first move and surprised myself.
Never have I ever had a flirtation interrupted by a very badly timed phone call.
Never have I ever been attracted to someone because they were good at their job.
Never have I ever kept a message because it made me feel wanted.
Never have I ever told my friends a date went badly while privately planning the next one.
Never have I ever been someone's secret crush and found out years later.
Never have I ever turned a quick goodbye into a very long goodbye.
Never have I ever had to tell a friend that their friend was flirting with me.
Never have I ever wished a polite hug had lasted a little longer.
Never have I ever realised halfway through a conversation that I was being flirted with.
Never have I ever used a pet as an excuse to talk to its attractive owner.
Never have I ever let a crush win an argument that didn't matter.
Never have I ever gone on a second date for the food and stayed for the chemistry.
Never have I ever been more interested after hearing someone speak another language.
Never have I ever forgotten a person's name immediately after being introduced because they were attractive.
Never have I ever spent more time choosing a date outfit than the date lasted.
Never have I ever had a kiss described as a plot twist.
Never have I ever flirted with someone and then panicked when they flirted back.
Never have I ever had friends spot my crush before I admitted it.
Never have I ever turned off notifications so I could stop waiting for one person.
Never have I ever kept wearing a piece of clothing because someone once complimented it.
Never have I ever found someone more attractive after they apologised properly.
Never have I ever planned a romantic surprise and had the plans go wrong.
Never have I ever made an excuse to sit on the same side of a table as a date.
Never have I ever had a date end because we couldn't stop laughing.
Never have I ever borrowed a jacket and been suspiciously slow to return it.
Never have I ever taken a relationship quiz and answered as if I were dating my crush.
Never have I ever texted a friend from a date to say the chemistry was unreal.
Never have I ever fancied a grown-up TV character because of their confidence.
Never have I ever saved someone's contact with a nickname they knew nothing about.
Never have I ever found it easier to discuss sex by text than face to face.
Never have I ever changed a romantic plan because I needed more time to feel comfortable.
Never have I ever pretended to understand a sexual reference that I actually had to look up.
Never have I ever learned something helpful about sex from a friend.
Never have I ever asked a partner to slow down and been glad I spoke up.
Never have I ever discovered that a supposedly universal turn-on did nothing for me.
Never have I ever been attracted to someone who was the opposite of my usual type.
Never have I ever used humour to get through an awkward conversation about sex.
Never have I ever told a partner a kiss didn't have to lead to sex.
Never have I ever changed my mind about spending the night and said so.
Never have I ever dated someone whose confidence helped me feel better about my own body.
Never have I ever confused being desired with being cared for.
Never have I ever felt relieved after honestly discussing sexual health with a partner.
Never have I ever realised the wait was more exciting than the date.
Never have I ever needed to explain that my quietness didn't mean I was comfortable.
Never have I ever felt more attracted to a partner after they respected a clear no.
Never have I ever had a completely unromantic moment become a favourite relationship memory.
Never have I ever stayed in bed talking so long that breakfast became lunch.
Never have I ever carefully planned a date I called "last-minute."
Never have I ever had a partner's compliment change how I saw a feature I disliked.
Never have I ever discovered a romantic preference through trial and error.
Never have I ever been embarrassed by how quickly I replied to someone attractive.
Never have I ever felt jealous of a person I had already turned down.
Never have I ever had to tell someone I liked them but didn't want the same kind of relationship.
Never have I ever looked forward to a date's goodbye more than its beginning.
Never have I ever had a flirtation that worked better in a group than alone.
Never have I ever made a boring errand into a date.
Never have I ever sent a voice note because the text version didn't sound flirty enough.
Never have I ever rerecorded a voice note to sound less obviously excited.
Never have I ever kept something from a date that only made sense to me.
Never have I ever made a private joke with a partner in a room full of people.
Never have I ever found it hard to sleep beside someone I was very attracted to.
Never have I ever learned that fancying someone can't fix never talking things through.
Never have I ever delayed a difficult relationship conversation because the next date sounded fun.
Never have I ever been disappointed that a romantic message turned out to be a group message.
Never have I ever felt proud of how calmly I handled rejection.
Never have I ever asked someone out without asking friends to review the message first.
Never have I ever had my flirting mistaken for customer service.
Never have I ever mistaken customer service for flirting.
Never have I ever found someone's handwriting unexpectedly attractive.
Never have I ever stopped liking someone after hearing how they talked about an ex.
Never have I ever received a compliment that made my whole journey home better.
Never have I ever flirted by sending someone an oddly specific meme.
Never have I ever had a crush entirely based on a shared musical taste.
Never have I ever had a romantic plan improved by cancelling the expensive part.
Never have I ever wanted someone to ask me to stay and pretended I was ready to leave.
Never have I ever been relieved when a date admitted they were nervous too.
Never have I ever explained that a sleepover invite really did mean just sleeping.
Never have I ever cried during a personal chat when I didn't expect to.
Never have I ever told a partner what I liked instead of hoping they would guess.
Never have I ever found a better way to discuss desire after a bad first attempt.
Never have I ever made a romantic connection while both of us were avoiding a party.
Never have I ever had a romantic interest become a genuinely good friend.
Never have I ever chosen peace over another round of exciting mixed signals.
Never have I ever apologised for a flirty joke that landed badly.
Never have I ever felt closer to someone after admitting an insecurity.
Never have I ever noticed that I flirt differently when I feel safe.
Never have I ever wanted a partner to praise my personality as much as my appearance.
Never have I ever found someone more attractive after they stood up for themselves.
Never have I ever found a practical act of care more romantic than a grand gesture.
Never have I ever been surprised by what I missed after a casual connection ended.
Never have I ever admitted that a romantic fantasy wouldn't actually suit my life.
Never have I ever asked for a second chance to say something honestly on a date.
Never have I ever had a deep chat change a relationship more than a kiss did.
Never have I ever been glad I kept a romantic experience off social media.
Never have I ever left a date liking myself more than when I arrived.
`,
  },
  {
    kind: "likely",
    deep: false,
    text: `
Who is most likely to turn a coffee date into a weekend itinerary?
Who is most likely to have a crush nobody here would guess?
Who is most likely to flirt with their eyes and deny every word of it?
Who is most likely to forget their own advice when someone attractive texts?
Who is most likely to make the first move and then need a minute to recover?
Who is most likely to have a suspiciously specific ideal date?
Who is most likely to be someone's secret favourite at a party?
Who is most likely to have a separate playlist for getting ready for dates?
Who is most likely to receive a flirty message and hold a group consultation?
Who is most likely to go quiet when their actual crush walks in?
Who is most likely to fall for the person making everyone laugh?
Who is most likely to make a romantic gesture look effortless after hours of planning?
Who is most likely to use a terrible pickup line with excellent delivery?
Who is most likely to stay for one more song because someone cute is dancing?
Who is most likely to flirt without realising they're doing it?
Who is most likely to remember exactly what their crush wore the first time they met?
Who is most likely to have a date outfit ready before having a date?
Who is most likely to make a voice note sound like a private invitation?
Who is most likely to give someone butterflies with a completely ordinary compliment?
Who is most likely to ask directly what you like in bed?
Who is most likely to turn a board-game rivalry into romantic tension?
Who is most likely to prefer a slow-burn romance and still complain about the wait?
Who is most likely to have met an ex in an absurdly unlikely place?
Who is most likely to be brave in the group chat and shy in person?
Who is most likely to have a crush on someone because of their hands?
Who is most likely to accidentally make a date feel like a podcast interview?
Who is most likely to ask for a kiss with impressive confidence?
Who is most likely to make someone feel attractive without commenting on their body?
Who is most likely to find competence more attractive than looks?
Who is most likely to insist there is no chemistry while smiling at every message?
Who is most likely to turn a grocery run into a romantic memory?
Who is most likely to have their dating history require a diagram?
Who is most likely to admit a crush at the worst possible moment?
Who is most likely to make a long-distance flirtation work through sheer conversation?
Who is most likely to have kissed someone and then forgotten where they parked?
Who is most likely to date someone their friends didn't think much of at first?
Who is most likely to have a charmingly old-fashioned romantic habit?
Who is most likely to save the receipt from an excellent first date?
Who is most likely to be attracted to an unusual accent?
Who is most likely to take a romantic hint literally and miss the whole point?
Who is most likely to choose a date venue based on the lighting?
Who is most likely to imagine a whole romance that never happened?
Who is most likely to send a confident flirt and immediately throw their phone on the bed?
Who is most likely to be someone's unexpected type?
Who is most likely to flirt more successfully while claiming they're taking a dating break?
Who is most likely to know two people like each other before they admit it?
Who is most likely to bring excellent snacks to a romantic sleepover?
Who is most likely to ask a partner what makes them feel desired?
Who is most likely to remember what you're not okay with?
Who is most likely to be kind during an awkward moment in bed?
Who is most likely to turn a practical text into a flirty exchange?
Who is most likely to have a crush on the person who fixes the party speaker?
Who is most likely to miss a romantic opportunity because they were hungry?
Who is most likely to arrive early for a date and pretend they just got there?
Who is most likely to have an impressively honest dating profile?
Who is most likely to be secretly sentimental about a casual fling?
Who is most likely to enjoy the build-up more than going on the date?
Who is most likely to be better at ending things kindly than starting them confidently?
Who is most likely to notice when someone's flirting becomes uncomfortable?
Who is most likely to make a partner feel safe admitting inexperience?
Who is most likely to defend their crush on a grown-up film villain?
Who is most likely to be won over by a well-written message?
Who is most likely to flirt through a shared calendar invitation?
Who is most likely to say they have no type and then describe the same person three times?
Who is most likely to have a date story that sounds made up?
Who is most likely to overthink whether a hug lasted long enough?
Who is most likely to remember the music from a kiss more clearly than the location?
Who is most likely to make a romantic dinner from what is already in the fridge?
Who is most likely to ask personal questions instead of small talk on a date?
Who is most likely to have someone's parents approve of them before the second date?
Who is most likely to check that their date got home without making it feel routine?
Who is most likely to be unexpectedly confident discussing sex with a partner?
Who is most likely to have a crush on a person's laugh?
Who is most likely to plan a romantic escape and forget to book transport?
Who is most likely to make asking "is this okay?" feel easy?
Who is most likely to keep a first-date outfit for sentimental reasons?
Who is most likely to spot when a charming person is bad at talking things through?
Who is most likely to send a romantic message with a devastating typo?
Who is most likely to need a nap when they think they need a pep talk?
Who is most likely to have a partner who becomes part of this friend group?
Who is most likely to become attractive to someone halfway through a serious conversation?
Who is most likely to have a date turn into a walk that lasts for hours?
Who is most likely to buy a scent because it reminds them of someone?
Who is most likely to respectfully talk their way out of an unwanted kiss?
Who is most likely to tell a date what they want without playing games?
Who is most likely to choose a goodnight call over a hundred scattered messages?
Who is most likely to be nervous only after the date has already gone well?
Who is most likely to make a romantic promise they can actually keep?
Who is most likely to have secret admirers at work without noticing?
Who is most likely to ask whether a date is a date before agreeing to it?
Who is most likely to have an ex who still recommends them as a person?
Who is most likely to pack for an overnight stay they claim wasn't planned?
Who is most likely to confess that the sexy outfit is uncomfortable?
Who is most likely to find emotional maturity ridiculously attractive?
Who is most likely to turn a five-minute goodbye into a missed train?
Who is most likely to date someone who teaches them a completely new hobby?
Who is most likely to have the best story about a failed romantic surprise?
Who is most likely to take charge of a date and then ask whether the other person is enjoying it?
Who is most likely to remember someone's coffee order after one date?
Who is most likely to talk frankly about sexual health without making it awkward?
Who is most likely to have a completely different flirting personality online?
Who is most likely to realise they're bored, not actually crushing on someone?
Who is most likely to have their best date at a place that cost nothing?
Who is most likely to turn down a very attractive person for a very sensible reason?
Who is most likely to directly ask for a hug?
Who is most likely to fall for someone after seeing them cook?
Who is most likely to exchange flirty glances across an entire room?
Who is most likely to make a thoughtful playlist after one conversation?
Who is most likely to be someone's favourite person to wake up beside?
Who is most likely to have a crush on a friend and handle it maturely?
Who is most likely to say something romantic while trying to say something practical?
Who is most likely to have a hidden romantic streak under a sarcastic exterior?
Who is most likely to respect a change of mind without making it a big thing?
Who is most likely to admit they fancy someone but aren't right for each other?
Who is most likely to make the first anniversary of a tiny event into a celebration?
Who is most likely to help a friend start an awkward chat about sex?
Who is most likely to have a flirty joke become a real relationship?
Who is most likely to look most attractive when they forget anybody is watching?
Who is most likely to have an unexpectedly detailed opinion about good kissing?
Who is most likely to tell their partner a difficult truth with kindness?
Who is most likely to fall for someone's ability to listen?
Who is most likely to stop replying to mixed signals even when the chemistry is strong?
Who is most likely to ask for a romantic evening with absolutely no agenda?
Who is most likely to get ready for a date while giving someone else dating advice?
Who is most likely to notice that a quiet friend has fallen in love?
Who is most likely to have a romantic story they will only tell after everybody else goes home?
Who is most likely to choose an honest connection over an impressive-looking couple photo?
Who is most likely to say a date went well and keep the juicy details private?
Who is most likely to surprise a partner by remembering what makes them feel confident?
Who is most likely to turn tonight into a story they tell on a future first date?
`,
  },
  {
    kind: "rather",
    deep: true,
    text: `
A first kiss in a quiet lift|A first kiss outside while waiting for a taxi
Date someone whose flirting is obvious|Date someone whose flirting takes three business days to decode
Know right away if they want to date you|Slowly fall for each other as friends
An unforgettable date with terrible food|An ordinary date with the best meal of your life
Receive a flirty handwritten note|Receive a flirty voice message you can replay
Be someone's first choice from the beginning|Become someone's favourite unexpected connection
Spend a romantic weekend somewhere familiar|Spend one brilliant night in a city neither of you knows
Kiss someone who makes you nervous|Kiss someone who makes you feel completely at ease
Have your crush ask for your number|Have your crush admit they have already wanted to ask for weeks
A partner who plans the whole date|A partner who brings two options and chooses with you
Have someone sing badly but sweetly to you|Get a song that says everything for them
Discover attraction through excellent conversation|Discover attraction through shared silence that feels comfortable
Be complimented on your appearance by a crush|Be complimented on the way you make them feel
A romantic surprise that almost goes wrong|A simple romantic plan that works beautifully
Go on a date with someone you already kiss well|Go on a date with someone you already argue well with
A partner who remembers every anniversary|A partner who notices every change in your mood
A partner who asks what you like in bed|A partner who clearly says what they like in bed
Take a relationship slowly despite intense attraction|Explore a relationship quickly despite being naturally cautious
A private romance nobody comments on|A relationship your friends openly celebrate
Have your date admit they're nervous|Have your date make you forget you were nervous
An amazing first date with no kiss|An awkward first date with an amazing kiss
Wake up beside someone after talking all night|Wake up to a message from someone who couldn't stop thinking about you
Date someone who flirts with words|Date someone who flirts with thoughtful actions
Be wanted for your confidence|Be trusted with someone's private feelings
Meet a date at a bookshop|Meet a date at a late-night food stall
A partner who hugs you out of the blue|A partner who plans thoughtful dates
Be surprised by a friend's romantic interest|Finally learn that a longtime crush likes you back
A kiss you both saw coming for months|A kiss after one surprisingly honest conversation
Great sex but awkward chats|Easy chats but needing time to click in bed
Have a partner who talks openly about desire|Have a partner who talks openly about insecurity
Stay in together with terrible takeaway|Go out together and leave the party early
Date a natural romantic who is shy about sex|Date a confident lover who is shy about romance
Have your crush remember your favourite drink|Have your crush remember a fear you mentioned once
Get a goodnight call every evening|Get one thoughtful letter every week
Date someone with the same love language|Date someone determined to learn yours
Be asked directly whether you want a kiss|Be told directly that someone would like to kiss you
Someone who makes you laugh when you're shy|Someone who quietly reminds you you're loved
Fall in love through a long friendship|Fall in love after an unexpectedly good second chance
Have an honest talk before sleeping over|Learn what you both want over a few dates
Be charming in person but awkward over text|Be brilliant over text but need time to relax in person
Make the first move with complete confidence|Have someone make a thoughtful first move toward you
Have a date cook something they have never tried|Cook together and both accept the possibility of disaster
Learn a partner's preferences through conversation|Learn a partner's preferences through patient feedback
Date someone whose friends already like you|Date someone whose pet immediately loves you
Have a romantic weekend ruined by rain|Have a romantic weekend improved by missing your train
A personal chat on a long drive|A personal chat while washing dishes
Be known as a wonderful kisser|Be known as someone who makes a partner feel safe
Date someone who teases you playfully|Date someone who gives you honest compliments
Keep your first date private for a month|Let your friends help you get ready for it
Have a partner whose touch calms you|Have a partner whose voice calms you
Be surprised by how well you click in bed|Be surprised by how easily you handle hard chats
Flirt successfully without realising|Know exactly what you're doing and still blush
Have a partner who asks how your needs have changed|Have a partner who tells you when their needs change
Take a romantic trip with almost no photos|Have one beautiful candid photo from an ordinary evening
Revisit the place of your first kiss|Recreate the meal from your first date
Have a date remember your smallest joke|Have a date remember your most serious answer
Date someone who likes your ordinary clothes best|Date someone who appreciates the effort when you dress up
A partner who can discuss sex without embarrassment|A partner who can admit embarrassment without shutting down
Be someone's calm after a difficult day|Be someone's favourite distraction on a good day
Get caught smiling at a flirty message|Accidentally read a flirty message aloud
Fall for someone who shares your taste in music|Fall for someone who introduces you to a completely different world
A partner who loves hugs and kisses|A partner who comforts you with words
Be asked on a date face to face|Be asked in a beautifully clear message
Have a romantic connection grow during a holiday|Have a romantic connection grow during an ordinary working week
Know when someone first became attracted to you|Know what made them decide to act on it
Talk early about sexual health|Talk early about where the relationship is going
A partner who enjoys slow mornings together|A partner who makes late evenings feel special
Make a romantic mistake and repair it well|Avoid a romantic mistake because you had an honest conversation
A date that starts as an adventure|A date that starts as a completely ordinary errand
Have a crush flirt with you in front of your friends|Have a crush quietly ask to see you alone
Have a partner who remembers what you dislike|Have a partner who keeps discovering what you enjoy
One huge romantic surprise each year|One little act of love every day
Talk about your limits before things get flirty|Talk about your limits as things happen
Date someone who is confident about their body|Date someone who helps you feel confident about yours
Experience strong attraction without emotional connection|Experience emotional connection while attraction develops slowly
A partner who spots when you need space|A partner who spots when you need a cuddle
Share a first kiss after a brilliant joke|Share a first kiss after an unusually honest answer
Fall for a person's ambition|Fall for a person's gentleness
A partner who asks what you fantasise about in a relationship|A partner who asks what you worry about in a relationship
Be surprised by an excellent date venue|Be surprised by how good a familiar place feels with the right person
Have your ideal romantic evening planned for you|Have someone genuinely enjoy the romantic evening you planned
Date someone whose interest is steady|Date someone whose romantic imagination is endless
A partner who handles rejection well|A partner who believes you when you say you care
Go on a date without using your phones|Have a date send you their favourite photos afterward
A relationship with lots of playful chats|A relationship with lots of quiet cuddles
Have someone tell you exactly why they want another date|Have someone confidently ask when they can see you again
A partner who can apologise for a thoughtless joke|A partner who can tell you kindly when your joke hurt
Fall for someone's speaking voice|Fall for the way they listen
Admit an unusual romantic preference on the first date|Discover you share it after several dates
A partner who looks after you after sex|A partner who makes you feel loved before sex
Be remembered for a thoughtful first date|Be remembered for a kind goodbye
Have your crush compliment your confidence|Have your crush compliment a detail you thought nobody noticed
Date someone who is direct about wanting you|Date someone who is patient about getting to know you
A partner who laughs off an interruption during sex|A partner who kindly restarts an awkward chat about sex
An adventurous date with someone familiar|A familiar date with someone completely new
Be someone's favourite person to call after midnight|Be someone's favourite person to have breakfast with
Hear a surprising romantic answer|Be asked something romantic nobody has asked you before
Have a partner who makes sexual conversations feel normal|Have a partner who makes emotional conversations feel safe
Keep the memory of a brilliant kiss forever|Keep the feeling of being completely understood forever
Date someone who is very different from your ex|Date someone whose good qualities remind you of what you once valued
Be pleasantly surprised by a blind date|Have a longtime friend become an excellent date
Have a partner who protects your privacy online|Have a partner who protects your confidence in a room full of friends
Experience a romantic spark during a power cut|Experience a romantic spark while waiting out a storm
Be asked how you want to be comforted|Be asked how you want to be celebrated
Have a date reveal a surprisingly soft side|Have a date reveal a surprisingly bold side
Share the best kiss of your life on a mediocre date|Share the best conversation of your life on a mediocre date
Someone who laughs off awkward moments in bed|Someone who often asks if you're happy with your sex life
Have someone find your laugh irresistible|Have someone find your way of thinking irresistible
Spend an evening flirting without knowing it|Spend an evening knowing you're both flirting and enjoying every minute
Have a partner who tells you when they feel disconnected|Have a partner who notices when you feel disconnected
Be the person who asks for a second chance|Be the person who decides whether to offer one
Date someone who keeps their romantic promises modest|Date someone who enjoys grand romantic plans and follows through
Have a first kiss during a quiet moment at a party|Have a first kiss at the end of an unexpectedly ordinary afternoon
Know your partner feels desired|Know your partner feels accepted
Choose a relationship with peaceful attraction|Choose a relationship with exciting uncertainty for a short time
Have a partner who respects an unspoken hesitation enough to ask|Have a partner who welcomes a clearly spoken change of mind
Be someone's favourite story from a holiday|Be someone's favourite part of coming home
Share an embarrassing romantic memory|Share an honest romantic hope
A partner who checks before hugging you|A partner who says what makes them feel comfortable
Receive a flirty message you can't stop smiling at|Have a conversation you can't stop thinking about
Know someone likes your dressed-up self|Know someone likes your sleepy Sunday self
Date someone who has learned from a difficult relationship|Date someone who has learned to enjoy their own company
Have a partner who asks for feedback kindly|Have a partner who receives feedback without defensiveness
Keep a romantic experience completely offline|Share one photo and keep the story private
Be brave about admitting attraction|Be brave about admitting a relationship is not right
Have a date tell you they feel safe being themselves|Have a date tell you they lost track of time with you
Choose a connection that surprises your friends|Choose a connection that feels obvious to everybody except you
Have a partner who knows when to flirt|Have a partner who knows when to simply listen
Remember every detail of your favourite kiss|Remember exactly how you felt before it happened
End tonight with an unexpected crush|End tonight understanding your existing crush much better
`,
  },
  {
    kind: "dare",
    deep: false,
    text: `
Give your flirting style a restaurant review, complete with a star rating.
Say “your taxi is here” as though you're hoping the person will stay.
Invent the title of a memoir about your dating life.
Pitch a perfume inspired by your romantic personality.
Deliver an absurdly formal invitation to a first date.
Describe your ideal kiss using three weather words and no body details.
Describe your most convincing “I absolutely meant to send that” face.
Turn the phrase “I brought snacks” into a romantic film trailer line.
Name three things that make an adult attractive without mentioning appearance.
Make up a dating bio for the most confident version of you.
Say “we should do this again” in three different levels of confidence.
Create a warning label for your texting habits when you have a crush.
Pitch the other player a romantic date at the least romantic place you can imagine.
Give a ten-second acceptance speech for the award “Most Likely to Overthink a Kiss”.
Describe your dating type as though you're ordering a takeaway.
Act out spotting your crush while carrying too many shopping bags.
Say one compliment you would enjoy receiving and practise accepting it without arguing.
Invent a two-line love letter to a completely ordinary household object.
Present a business case for asking someone on a second date.
Give someone advice about sending "you awake?" at midnight. Don't send a real message.
Name a song that matches your flirting energy and explain the choice.
Give a weather report for your love life this month.
Describe your reaction when a crush replies immediately.
Give your worst dating habit a harmless superhero name.
Demonstrate how you would politely interrupt a date that won't let you speak.
Invent an excellent first-date question and ask it to the whole room.
Write a dating bio for a vampire looking for a serious relationship.
Say “I remembered your coffee order” like it belongs in a romance novel.
Pretend you're giving an ex a one-line job reference. Be fair and don't use names.
Describe the perfect romantic evening without naming a destination or spending money.
Perform the walk of someone whose date just said they look wonderful.
Create a dramatic title for a perfectly ordinary goodnight message.
Name a green flag and give a thirty-second campaign speech supporting it.
Pretend to pitch a reality show about your friends reviewing your dating choices.
Make up a first-date invite in just seven words. Read it out.
Give a toast to the person you become when you stop overthinking attraction.
Say “I like you” as a shy librarian, a sports commentator, and yourself.
Describe your flirting technique as a cooking recipe.
Act like you're waving goodbye after an amazing date while trying to look cool.
Invent an award for the person who invented the comfortable silence.
Act out choosing an outfit for a date while pretending you don't care.
Which grown-up TV character would write you a terrible dating bio? Say why.
Create a romantic slogan for your least glamorous daily routine.
Say how you'd tell a partner you need a quiet night.
Name a romantic cliché you would defend in court and make your opening statement.
Give your dating-app swiping finger a motivational speech without opening an app.
Pretend you're a radio host taking a call from your overthinking dating self.
Describe your dream first date in the tone of a safety announcement.
Read “please find attached my feelings” as the opening of a romantic email.
Make up a rewards scheme for people who say what they mean.
Give a made-up crush a compliment about a skill, not their looks.
Act out realising halfway through a conversation that someone is flirting with you.
Describe a date outfit using only food names.
Make up a mock-serious apology for replying too quickly to someone attractive.
Pretend a dating coach asked about your latest dating habit. Answer honestly.
Create a three-step guide to ending a date kindly.
Say “I saved you a seat” in your most charming voice.
Pretend to explain the concept of romantic chemistry to an alien.
Give your future partner a funny instruction manual title.
Introduce yourself like a friend setting you up on a date. Say something kind.
Describe a romantic disaster as a customer-support ticket.
Invent a dating show challenge that would reveal emotional maturity.
Perform the facial expressions of receiving a flirty message in a serious meeting.
Say one question you would ask before planning an overnight trip with a partner.
Suggest two date ideas and let your made-up date pick one.
Pitch a romantic film where the big moment is an honest chat.
Make up a romantic nickname for your most reliable personal quality.
Act out rehearsing a first move and then deciding to simply be honest.
Say “I would like to kiss you” in a clear, pressure-free sentence.
Make up a sweet text for a partner who's had a hard day.
Give a five-word review of your own ability to take a romantic hint.
Describe your love language as a shop that opens at unusual hours.
Make up a flirty line about charging your phone that doesn't sound like a threat.
Give a kind answer to a partner who says "I changed my mind."
Pretend to give an award to someone who taught you a dating lesson. No names needed.
Choose a harmless object nearby and turn it into the centrepiece of a romantic advert.
Make up a sleepover invite that makes it clear sex isn't expected.
Invent a rom-com title using the last thing you ate.
Act out the opening of a voice note to a crush. You don't have to send it.
Act out trying to look relaxed while waiting outside a first-date venue.
Give a passionate thirty-second defence of a low-cost date idea.
Make up a dating slogan that admits you need comfort sometimes.
Say one thing you wish a partner would value about your personality.
Invent a flirty opening line for a person who has never used the internet.
Pretend to introduce your romantic history as a museum exhibition.
Describe an ideal romantic holiday using only things you would pack.
Say how you'd tell a partner you want more hugs than they do.
Give your best “I was not waiting for your message” line in text or voice.
Create a romantic dinner menu with three dishes named after relationship green flags.
Say "take your time" like you really mean it.
Compliment a made-up crush without saying cute, hot, or beautiful.
Invent a romantic fortune-cookie message that you would actually enjoy receiving.
Act like your phone's voice assistant is giving you dating advice.
Offer a cheerful closing statement for a date that was pleasant but had no spark.
Describe your romantic confidence as a phone battery percentage and explain why.
Act out hearing your crush use your name in a voice note.
Create a one-sentence romantic contract with one entirely ridiculous clause.
Say how you'd check if a partner is happy to discuss something personal.
Invent a dating app feature that would save you from your own habits.
Give a made-up first kiss a film age rating. Say why in one sentence.
Pitch the benefits of telling someone you like them without a twelve-message build-up.
Act out a kind goodbye after a date.
Make up a playful compliment about someone's taste in snacks.
Act out waiting for someone to finish typing a message. Be dramatic.
Create a dating profile headline for your fully rested, well-fed self.
Say what you'd ask after trying something new together in bed.
Invent a romantic evening where the dress code is maximum comfort.
Pretend to sell a class called “How to Accept a Compliment Without Panicking”.
Describe your ideal partner's energy using three kinds of music.
Pretend someone asked you out. Give a clear, kind answer instead of "maybe."
Invent a romantic text that contains a practical question about dinner.
Say how you'd ask for hugs without sex tonight.
Act out the moment your friends realise you have a new crush.
Give a harmless household object an unexpectedly romantic backstory.
Create an award category for a thoughtful habit you value in a partner.
Compliment a made-up partner for handling a difficult chat well.
Describe a romantic misunderstanding as though you're reporting a traffic incident.
Invent the least useful advice a dating guru could give, then correct it.
Say one thing that would make you feel less shy during sex.
Give a younger adult one kind tip about feeling confident in bed.
Create a seven-word invitation to a date that leaves room for a comfortable no.
Act out pretending not to notice that your crush has joined the room.
Give a goodbye speech to a dating idea you no longer believe.
Say "we can just talk" in a way that puts someone at ease.
Compliment a made-up partner on something other than their looks.
Invent a three-item packing list for your romantic personality.
Say how you'd ask a partner to keep your private photos and stories to themselves.
Describe a romance built around your favourite boring activity.
Give the other player a twenty-second trailer for the next chapter of your love life.
End your turn with a kind sentence you would want to hear after admitting a crush.
`,
  },
];

export const nightPrompts: Prompt[] = packs.flatMap((pack, index) =>
  pack.text
    .trim()
    .split("\n")
    .map((line, i) => ({
      id: `night-${index}-${i}`,
      kind: pack.kind,
      heat: "afterdark",
      adult: true,
      deep: pack.deep,
      text: pack.kind === "rather" ? "Would you rather…" : line.trim(),
      ...(pack.kind === "rather"
        ? { options: line.trim().split("|") as [string, string] }
        : {}),
    })),
);
