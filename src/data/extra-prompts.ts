import type { Heat, Kind, Prompt } from "./prompts";

// Original editorial packs. Sources informed the themes, never copied question lists.
// Keep existing packs in place and append new ones so saved prompt IDs stay stable.
const packs: { kind: Kind; heat: Heat; deep: boolean; text: string }[] = [
  {
    kind: "truth",
    heat: "chill",
    deep: true,
    text: `
What is a tiny tradition you would like to keep for the rest of your life?
Which ordinary day would you like to experience one more time?
What did someone once notice about you that made you feel understood?
Which place holds a version of you that nobody in this room has met?
What part of your personality comes from someone you admire?
What is a small promise to yourself you have actually kept?
Who taught you something useful without realising they were teaching you?
What is an everyday luxury you would struggle to give up?
Which meal reminds you of a person rather than a place?
What did you think adulthood would feel like by now?
What is a compliment you find difficult to accept, even when you believe it?
Which childhood interest deserves another chance in your life?
What is a quiet sign that you are having a good week?
What kind of company makes silence feel comfortable?
What have you learned from a friend whose life is very different from yours?
Which photo would you keep if you could save only one from the past year?
What have you recently done for the first time without anyone cheering you on?
What is something you like about the way you were brought up?
Which thing in your home has a story visitors would never guess?
What is a decision that felt small at the time but changed who you met?
Who is someone you understood better after getting older?
What is a skill you would like to learn badly before learning it well?
When did a stranger restore a little of your faith in people?
What does a genuinely restful day look like when nobody is watching?
What is something you enjoy more now that you have stopped trying to impress people?
Which person made a new place feel less unfamiliar?
What is the most useful thing a difficult job taught you?
What is a moment you are glad you did not photograph?
What is an opinion of yours that softened after meeting someone?
What does friendship look like when everyone is busy?
Which part of a normal day do you wish you could slow down?
What is a childhood ambition you would still quietly say yes to?
Which kind of kindness do you notice immediately?
What is something you are learning to do without apologising?
What would you want a new friend to know before making plans with you?
Which memory makes you feel lucky to have known a particular person?
What is a responsibility you are proud people trust you with?
What is something money has made easier, but not better?
When did you last change your mind because you listened properly?
What is a part of your life that feels enough, exactly as it is?
`,
  },
  {
    kind: "truth",
    heat: "bold",
    deep: true,
    text: `
What are you still trying to earn that should never have needed earning?
Which expectation are you carrying that no one actually asked you to carry?
When have you mistaken being needed for being loved?
What do you make jokes about because a serious conversation would be harder?
What is something you forgive in others more easily than in yourself?
Which part of being successful sounds less appealing the closer you get to it?
What do you usually need when you say you need space?
What is a decision you defend more strongly than you actually believe in it?
When has protecting your peace looked selfish to someone else?
What do you wish someone had explained before your first real disappointment?
Which old description of you are people still using after you have outgrown it?
What are you afraid would happen if you became less useful to people?
What is a boundary you understood only after someone crossed it?
What has envy helped you admit that you want?
Which dream have you made smaller so it feels safer to discuss?
When has loyalty kept you somewhere longer than it should have?
What would you stop doing if being impressive stopped mattering?
What is a version of success you inherited rather than chose?
What is something you miss about a person without missing the relationship?
What kind of conflict makes you go quiet, and what does that silence mean?
When have you confused patience with postponing a difficult decision?
What would you like people to believe about you when you are not in the room?
What do you find harder: asking for help or accepting it without repayment?
What did you need from a friendship that you never actually asked for?
What is a mistake you can explain now without trying to excuse it?
What is something you are grieving that would not look like a loss to everyone else?
Which achievement did not change how you felt about yourself the way you expected?
What are you tired of proving?
When do you feel like you are performing a version of yourself?
What would taking your own side look like this month?
What is an apology that changed the way you understood someone?
What do you wish you could tell someone without having to manage their reaction?
Which worry sounds unreasonable when you say it out loud but still follows you around?
What have you kept private because you wanted to enjoy it before people had opinions?
What is something your younger self would find surprising about your priorities?
What do you do when you want reassurance but do not want to ask for it?
What is a choice you made for survival that you now judge too harshly?
What has become easier since you stopped needing everyone to understand you?
Which relationship taught you the difference between an explanation and an excuse?
What would you attempt if nobody could announce it before you were ready?
`,
  },
  {
    kind: "truth",
    heat: "afterdark",
    deep: true,
    text: `
What kind of attention feels like affection to you, and when has that confused you?
What have you called independence when it was really a fear of depending on someone?
Which part of falling in love feels exciting, and which part feels like losing control?
What do you tend to hide when you are trying to seem easy to love?
How do you know a relationship is peaceful rather than simply distant?
What is something you learned about commitment after the excitement wore off?
When has someone made room for a part of you that you usually keep small?
What would a partner need to understand about the way you retreat?
What is a need you have tried to disguise as a preference?
Which romantic expectation would you rather unlearn than have fulfilled?
What is a conversation you would need before trying again with someone?
What is the difference between missing someone and wanting them back, for you?
Which kind of inconsistency do you find yourself making excuses for?
What are you afraid a person might discover after they get comfortable with you?
What does a convincing apology from a partner have to include?
When have you mistaken intensity for compatibility?
What is something you need in a relationship that your friends might not expect?
How has the way you want to be loved changed in the last few years?
What is a question you wish someone had asked before assuming you were fine?
When do you find it hardest to believe someone has chosen you freely?
What is an act of care you have learned to recognise only in hindsight?
Which part of dating gets harder when you start respecting yourself more?
What does emotional availability look like in your everyday actions?
When have you stayed because leaving would make the story feel unfinished?
What is a habit you would want to change before sharing a home with someone?
What is a promise about love you no longer make casually?
What is something you have mistaken for a deal-breaker because it frightened you?
Which compliment from someone you loved changed how you saw yourself?
What does being chosen look like after the first few months?
When has being right cost you a chance to be close?
What are you unwilling to trade for chemistry now?
What is a truth about a past relationship you can say without making anyone the villain?
What would make a difficult conversation feel safe enough to stay in?
How do you want someone to respond when you admit you are jealous?
What is a way you have asked for love that other people may not have recognised?
What does trust let you stop doing?
What are you still learning about receiving affection without suspicion?
When has a relationship asked you to be a person you did not want to become?
What is something you would rather be honest about early, even if it ends things?
What would a love story built around your actual life look like?
`,
  },
  {
    kind: "dare",
    heat: "chill",
    deep: true,
    text: `
Give one person here a compliment about something they chose, rather than how they look.
Tell the room about a small win you nearly forgot to celebrate.
Name one thing a person here has made easier for you.
Choose a song that says something about your week and explain the choice.
Describe a place you miss using just three sensory details.
Finish this sentence without making a joke: “Lately, I have been proud of myself for…”
Tell someone here about a good first impression they made.
Thank someone in the room for a small thing they probably do not remember doing.
Share one personal rule that has made your days kinder.
Pick an object nearby and explain what memory you would attach to it tonight.
`,
  },
  {
    kind: "dare",
    heat: "bold",
    deep: true,
    text: `
Say one thing you would like more support with. The room only listens.
Give yourself the advice you would give your closest friend in your current situation.
Share a belief you changed and name what changed it.
Say a kind sentence about yourself without adding a disclaimer.
Describe a decision you are proud of that did not look impressive from the outside.
Give a willing player a sincere observation about a strength they might overlook.
Finish “I have been acting like I do not care about…” with something you can comfortably share.
Name a habit you are trying to leave behind and one thing you want in its place.
Tell the room one way your life is better than it was a year ago.
Describe a boundary you would like to practise, without naming the person it involves.
`,
  },
  {
    kind: "dare",
    heat: "afterdark",
    deep: true,
    text: `
Say the words you would want to hear after admitting you were scared of getting hurt.
Describe the kind of care that reaches you on a difficult day.
Give a fictional future partner one honest piece of guidance about loving you.
Say one thing you now know to ask before assuming a relationship is going somewhere.
Finish “I feel closest to someone when…” without using the word love.
Describe one romantic expectation you are ready to stop pretending you have.
Say a sentence you wish you could have told your younger self after a breakup.
Explain what a healthy second chance would need to look like for you.
Name one promise you can comfortably make in a relationship and one you cannot.
Tell the room about a quiet, everyday gesture you think is romantic.
`,
  },
  {
    kind: "never",
    heat: "chill",
    deep: true,
    text: `
Never have I ever found an old message that made me realise how much had changed.
Never have I ever kept something ordinary because it reminded me of a good day.
Never have I ever become friends with someone I initially misunderstood.
Never have I ever felt unexpectedly at home in a place I had just arrived.
Never have I ever learned a recipe because I missed the person who made it.
Never have I ever changed my mind about a whole career after one conversation.
Never have I ever taken the long way home because I needed time to think.
Never have I ever written down a thought because I wanted my future self to remember it.
Never have I ever felt proud of a friend without knowing how to tell them.
Never have I ever revisited a childhood place and found it strangely small.
Never have I ever started a tradition without realising it was becoming one.
Never have I ever received help from someone I barely knew.
Never have I ever made a new friend by admitting I did not know what I was doing.
Never have I ever kept a note with someone’s handwriting on it.
Never have I ever said yes to an invitation that changed who I spent my life with.
Never have I ever discovered that a quiet person had the best stories.
Never have I ever realised I was repeating a phrase from someone who raised me.
Never have I ever been moved by a kind thing nobody expected credit for.
Never have I ever returned to an old hobby and remembered a part of myself.
Never have I ever realised a normal evening was going to become a favourite memory.
`,
  },
  {
    kind: "never",
    heat: "bold",
    deep: true,
    text: `
Never have I ever achieved a goal and wondered why I did not feel happier.
Never have I ever outgrown a friendship without either person doing anything wrong.
Never have I ever stayed in a conversation because I was afraid of seeming rude.
Never have I ever said yes when I needed someone to notice I meant no.
Never have I ever been relieved when a plan I wanted stopped working out.
Never have I ever felt lonely in a room full of people who knew me.
Never have I ever hidden good news because someone else was having a hard time.
Never have I ever kept helping because I did not know who I was without being useful.
Never have I ever realised I was living by a rule I never chose.
Never have I ever avoided someone because I did not want them to ask how I was.
Never have I ever needed an apology I knew I would not get.
Never have I ever turned down an opportunity because success would change too much.
Never have I ever been angrier about what something meant than about what happened.
Never have I ever felt more understood by a new friend than by an old one.
Never have I ever made a brave decision and felt frightened for weeks afterwards.
Never have I ever grieved a future that never actually happened.
Never have I ever realised I was defending a choice I regretted.
Never have I ever found it harder to accept kindness than criticism.
Never have I ever felt guilty for enjoying a life someone else would not approve of.
Never have I ever mistaken exhaustion for a failure of ambition.
`,
  },
  {
    kind: "never",
    heat: "afterdark",
    deep: true,
    text: `
Never have I ever asked a casual question because I was afraid to ask the real one.
Never have I ever missed feeling wanted more than I missed the person.
Never have I ever called something casual while quietly hoping it would change.
Never have I ever stayed quiet to keep a relationship from becoming a difficult conversation.
Never have I ever felt safer with someone after our first disagreement.
Never have I ever realised I was more attached to the possibility than the reality.
Never have I ever wanted reassurance and acted distant instead.
Never have I ever compared a new person to a memory that had become too generous.
Never have I ever cared for someone and still known we should not be together.
Never have I ever felt jealous of time I had no right to claim.
Never have I ever tried to become easier to love by needing less.
Never have I ever mistaken someone’s availability for their commitment.
Never have I ever chosen the familiar over the healthy.
Never have I ever been surprised by how gently someone handled an insecurity.
Never have I ever wanted to reconnect but not known which version of me to bring.
Never have I ever felt a relationship end before either person said the words.
Never have I ever kept a door open because closure sounded too final.
Never have I ever discovered I was capable of loving someone very differently the second time.
Never have I ever needed time to believe that affection did not come with a catch.
Never have I ever had to learn that compatibility includes how people repair things.
`,
  },
  {
    kind: "likely",
    heat: "chill",
    deep: true,
    text: `
Who is most likely to remember the little thing you said you were worried about?
Who is most likely to make a newcomer feel included without making a fuss?
Who is most likely to notice when someone needs a quieter seat at the table?
Who is most likely to keep a promise everybody else has forgotten?
Who is most likely to turn an ordinary day into a story worth retelling?
Who is most likely to make a difficult place feel like home?
Who is most likely to teach you something patiently for the third time?
Who is most likely to celebrate a small win properly?
Who is most likely to notice beauty on a completely uneventful walk?
Who is most likely to become the person everyone associates with a tradition?
Who is most likely to send you something because it reminded them of one old conversation?
Who is most likely to make good company out of a delayed journey?
Who is most likely to preserve the stories everyone else forgets?
Who is most likely to make a person feel interesting just by listening?
Who is most likely to be quietly doing something generous nobody knows about?
Who is most likely to help without turning the help into a debt?
Who is most likely to remember exactly how you take your favourite drink?
Who is most likely to make a sensible choice feel like an adventure?
Who is most likely to leave a place better than they found it?
Who is most likely to make a friend in every decade of their life?
`,
  },
  {
    kind: "likely",
    heat: "bold",
    deep: true,
    text: `
Who is most likely to tell you a difficult truth with real care?
Who is most likely to start over in a city where they know nobody?
Who is most likely to challenge a rule after everyone else has accepted it?
Who is most likely to turn a setback into a change of direction?
Who is most likely to stand up for someone who is not in the room?
Who is most likely to recognise that they have changed their mind and say so?
Who is most likely to build a life that looks nothing like their original plan?
Who is most likely to make an apology without defending themselves halfway through?
Who is most likely to choose a peaceful life over an impressive one?
Who is most likely to bring the group back together after a long silence?
`,
  },
  {
    kind: "likely",
    heat: "afterdark",
    deep: true,
    text: `
Who is most likely to remember a small romantic detail years later?
Who is most likely to surprise a partner with how tender they can be?
Who is most likely to choose a difficult honest conversation over an easy assumption?
Who is most likely to make ordinary Tuesday evenings feel romantic?
Who is most likely to write a love letter and keep a rough draft?
Who is most likely to ask the question everyone is avoiding in a relationship?
Who is most likely to get better at love as they get older?
Who is most likely to love someone in ways that do not make it onto social media?
Who is most likely to take a long time to fall, then mean it completely?
Who is most likely to recognise good timing after years of bad timing?
`,
  },
  {
    kind: "rather",
    heat: "chill",
    deep: true,
    text: `
Keep every memory but lose the photographs|Keep the photographs but forget the days around them
Be taught one skill by a grandparent|Teach one skill to your future grandchild
Spend a year somewhere unfamiliar|See your hometown through a visitor’s eyes for a year
Have more time with your closest people|Have enough money to remove one worry from each of their lives
Know the story behind every object you own|Know the story behind every street you walk
Keep a perfect record of the best days|Keep a perfect record of the ordinary days between them
Always know how to comfort someone|Always know when to leave them space
Live near everyone you love|Travel anywhere with anyone you love once a year
Be very good at making new friends|Be very good at keeping old ones close
One long conversation with someone you admire|A year of short encouraging notes from them
Pass down a beloved family tradition|Start a new tradition that outlives you
Learn the story of your name|Learn the story of the person who chose it
Have a home everyone gathers in|Be the person who brings everyone together elsewhere
Know which ordinary day will become a favourite|Be surprised by it when you look back
Be able to revisit one place exactly as it was|See one place exactly as it will be in thirty years
Keep the talent you have|Swap it for the talent you always wished came naturally
Receive thoughtful advice before a mistake|Receive patient company after it
Have your happiest year behind you in perfect detail|Have your happiest year ahead of you as a complete mystery
Make one close friend on every journey|Keep one friend close through every journey
Discover a family story nobody told you|Create a story your family will tell for years
`,
  },
  {
    kind: "rather",
    heat: "bold",
    deep: true,
    text: `
Disappoint someone by choosing your own life|Live the life they chose and never disappoint them
Have the courage to leave sooner|Have the patience to stay until you are certain
Be understood by a few people|Be admired by everyone at a distance
Find out why an old friendship ended|Never need an explanation again
Be honest and risk being disliked|Be liked for a version of yourself you are tired of playing
Know which ambition is really yours|Know which fear is stopping you from pursuing it
Receive an apology you waited years for|Stop needing that apology to move forward
Have an uncomplicated life with less adventure|Have a complicated life full of stories you treasure
Lose a belief that comforts you|Keep a belief you are starting to doubt
Know the impact of every kindness you offered|Know the kindnesses done for you that you never noticed
Get the opportunity you missed|Get back the confidence you had before missing it
Be remembered for being dependable|Be remembered for making people feel brave
Forgive yourself for an old mistake|Understand why the person who hurt you made theirs
Choose the right thing with no recognition|Choose the popular thing and carry private doubts
Take a risk and tell everyone if it fails|Never try and never have to explain
Spend a year building something that may fail|Spend a year maintaining something you do not believe in
Know the truth about one difficult memory|Choose how much power that memory has over you
Be able to ask for what you need easily|Be able to hear no without doubting your worth
Keep the peace in every room|Never have to make yourself smaller to belong in one
Earn less with time to spare|Earn more while postponing the life you want
`,
  },
  {
    kind: "rather",
    heat: "afterdark",
    deep: true,
    text: `
Be loved exactly as you are now|Be loved by someone who makes you want to change
Know immediately if someone is emotionally available|Know immediately if you are
Get a second chance with new understanding|Meet someone new without your old fears
Have a partner who notices every mood|Have a partner who trusts you to explain each mood
Share all your history early|Let the past unfold naturally over time
Have a relationship everyone understands|Have one only the two of you need to understand
Be deeply missed by someone far away|Be quietly appreciated by someone nearby
Keep one perfect romantic memory untouched|Revisit it knowing reality may feel different
Be with someone who challenges your plans|Be with someone who supports the plans you already have
Know why someone stopped choosing you|Know why you kept trying to be chosen
Be someone’s great love story|Be someone’s safest place to land
Have effortless attraction and work on communication|Have effortless communication and work on attraction
Receive a clear answer you do not want|Wait for an answer that might be everything you want
Love someone during their hardest season|Be loved during yours without feeling you owe them
Be given complete honesty immediately|Be given honesty slowly with extra care
Share a home but have separate ambitions|Share one ambition but live in different cities
Be trusted with someone’s fears|Be the first person they want to tell good news
Let a relationship end while you still like each other|Stay long enough to know you tried everything
Have a love that changes your direction|Have a love that makes your chosen direction feel possible
Be brave enough to ask someone to stay|Be brave enough to let them choose to leave
`,
  },
  {
    kind: "dare",
    heat: "chill",
    deep: true,
    text: `
Describe a version of a perfect afternoon that costs almost nothing.
Tell the room about a time you were glad you changed your plans.
Name a small kindness you want to get better at offering.
Share a favourite memory of learning something slowly.
Describe a person you admire without mentioning their job or achievements.
Give a one-sentence thank-you to the person who taught you a useful everyday skill.
Tell a willing player something they do that makes people feel welcome.
Choose a word you want your next month to feel like and explain why.
Describe a moment this year when you felt properly present.
Share a line from your own life that would make a good chapter title.
Name an activity you would like to try with someone in the room.
Say something you have learned to appreciate about getting older.
Describe the feeling of arriving somewhere you are always welcome.
Tell the room about a time a simple invitation mattered to you.
Share one thing that can make a bad morning recoverable.
Describe a small part of your routine you hope never becomes automatic.
Tell someone here what you think they would be a patient teacher of.
Share a memory of being included when you expected to be overlooked.
Name a quality you would like your future home to have that has nothing to do with furniture.
Describe a good day you have already had that you would happily repeat.
`,
  },
  {
    kind: "truth",
    heat: "chill",
    deep: false,
    text: `
Which household task do you treat like an extreme sport?
What is the most unreasonable thing you have blamed on being tired?
Which item in your wardrobe has done too much overtime?
What is the most suspiciously specific thing your friends know about you?
Which made-up scenario have you spent far too long planning for?
What would your delivery driver say if they gave you a customer review?
Which completely normal activity makes you feel like an impostor?
What is the longest you have kept a borrowed item before it became emotionally yours?
Which fictional villain makes one or two fair points?
What is your least impressive personal record?
What is something you do at home that would look strange on a security camera?
Which purchase did you justify with mathematics that would not survive scrutiny?
What is the most dramatic thing you have said while hungry?
Which tiny thing do you always need to have the last word about?
What is an extremely low-stakes situation where you become competitive?
What is your most oddly specific talent on a night out?
Which daily task would you like to outsource to a very patient assistant?
What is the most elaborate meal you have called a snack?
Which conversation have you stayed in only because you could not find an exit?
What is the most ridiculous thing you have packed just in case?
Which item do you own in a completely unnecessary quantity?
What is a rule you enforce at home but ignore everywhere else?
What is your most irrational loyalty to a particular brand?
Which thing do you refuse to pay full price for on principle?
What is something everyone seems to find relaxing that stresses you out?
Which compliment would make you immediately suspicious?
What is a harmless secret you kept for a surprisingly long time?
Which song has permanently attached itself to an embarrassing memory?
What would your teenage self mock you for enjoying now?
What is your most regrettable attempt at fixing something yourself?
Which kitchen appliance do you trust least?
What is the most effort you have put into avoiding a very simple errand?
What is a luxury you became annoyingly accustomed to very quickly?
What is the most boring topic you could speak about passionately for ten minutes?
Which harmless superstition do you still follow just in case?
What is a purchase you would hide the receipt for, just to avoid the conversation?
Which opinion do you keep quiet until you know the room can handle it?
What is your worst contribution to a shared playlist?
What is your personal definition of “just around the corner” when giving directions?
Which recurring expense is really a tax on your personality?
`,
  },
  {
    kind: "dare",
    heat: "chill",
    deep: false,
    text: `
Introduce yourself like the host has just announced you on a late-night talk show.
Give a weather report for the current mood of the room.
Invent a fake cocktail named after your most annoying habit. It can be alcohol-free.
Do a silent advert for a chair with absolutely revolutionary features.
Pitch a documentary about the last time you lost your keys.
Explain an everyday household rule as if you are a royal spokesperson.
Give a tourist guide to the room you are sitting in.
Rename three things nearby as if they were expensive art pieces.
Speak like a very serious robot explaining why it wants a weekend off.
Create a sports-team chant for this group.
Invent a completely unnecessary app and explain its subscription tiers.
Act out someone trying to leave a video call before it has actually ended.
Give a five-star review of the floor.
Create a detective theory about who would steal the last biscuit in this room.
Pretend to be an interviewer asking a lamp about its career.
Name this evening’s imaginary reality show and give its opening line.
Perform a victory celebration for successfully opening a stubborn jar.
Invent an animal that would be very inconvenient to keep as a pet.
Describe your next errand like a dangerous expedition.
Present three fake facts about yourself with total confidence. Reveal that they are fake afterwards.
Give an overly diplomatic response to someone serving you terrible tea.
Act out what your alarm clock thinks of you.
Name a useless superpower for each person here.
Turn the phrase “the Wi-Fi is down” into a Shakespearean tragedy.
Create the world’s least intimidating motivational speech.
Make a ten-second jingle for your favourite type of bread.
Pretend you are a museum guide explaining a misplaced sock.
Demonstrate how you walk past a mirror when nobody is watching.
Hold a press conference about why you deserve the last slice.
Deliver bad news about a missing snack with the seriousness of a film detective.
Explain how to make toast as if the listener is a visiting alien.
Invent a national holiday celebrating something very ordinary.
Impersonate a GPS that has finally lost patience.
Describe your ideal nap in the style of a property listing.
Create a slogan that makes doing laundry sound glamorous.
Do a silent reenactment of an extremely polite argument.
Give the nearest cushion a performance review.
Introduce a willing player as a contestant on a bizarre talent show.
Invent a confusing new greeting and demonstrate it from a comfortable distance.
Present an award to someone for a very specific habit the group loves.
`,
  },
  {
    kind: "never",
    heat: "chill",
    deep: false,
    text: `
Never have I ever opened the fridge hoping the contents had changed.
Never have I ever used a work phrase in a completely inappropriate casual conversation.
Never have I ever tried to unlock my front door with the wrong object in my hand.
Never have I ever Googled a word immediately after pretending I understood it.
Never have I ever bought a notebook to become an entirely different person.
Never have I ever given an appliance a pep talk.
Never have I ever used the fancy plates for a very unimpressive meal.
Never have I ever paid for delivery from somewhere I could see from my window.
Never have I ever accidentally kept the sticker on a new outfit all day.
Never have I ever judged someone’s fictional character choices far too seriously.
Never have I ever arrived at an event on the wrong day.
Never have I ever practised my signature when I was supposed to be taking notes.
Never have I ever put something somewhere safe and never found it again.
Never have I ever watched someone struggle with something I had just struggled with myself.
Never have I ever forgotten what I was saying halfway through a voice note.
Never have I ever been personally offended by my own screen-time report.
Never have I ever bought an ingredient for one recipe and kept it for years.
Never have I ever acted casual after tripping in public.
Never have I ever saved a number under a description instead of a name.
Never have I ever felt competitive about loading a dishwasher.
Never have I ever started cleaning one drawer and somehow rearranged an entire room.
Never have I ever refused a bag and immediately regretted it.
Never have I ever eaten breakfast food for every meal of a day.
Never have I ever called a friend just to ask them what I should eat.
Never have I ever been scared by my own reflection at night.
Never have I ever bought a book because I liked the cover and nothing else.
Never have I ever checked the time and immediately needed to check it again.
Never have I ever celebrated a meeting being cancelled more than actual good news.
Never have I ever used a shopping basket as an optimistic limit and ignored it.
Never have I ever confidently pulled a door clearly labelled push.
Never have I ever returned to a shop because I could not stop thinking about something I did not buy.
Never have I ever been late because I changed outfits more than three times.
Never have I ever had a personal rivalry with a printer.
Never have I ever promised to bring something to a party and bought it on the way.
Never have I ever introduced two people whose names I could not remember.
Never have I ever made a to-do list with something already finished just to tick it off.
Never have I ever eaten something over the sink to avoid washing a plate.
Never have I ever lost an argument to a self-checkout machine.
Never have I ever pretended a burnt meal was meant to be smoky.
Never have I ever watched a tutorial while actively doing the thing incorrectly.
Never have I ever had to apologise for something I said before coffee.
Never have I ever written a strongly worded review in my head and never posted it.
Never have I ever kept a box because it was “a really good box”.
Never have I ever bought something because I was standing in a slow queue.
Never have I ever had a package arrive while I was explaining why I needed to spend less.
Never have I ever treated finding a parking space like a personal achievement.
Never have I ever set a reminder and ignored it with full awareness.
Never have I ever had an entire conversation with someone’s pet while ignoring the person.
Never have I ever asked a question and then realised the answer was written directly in front of me.
Never have I ever watched a sporting event purely to understand the memes.
`,
  },
  {
    kind: "likely",
    heat: "chill",
    deep: false,
    text: `
Who is most likely to negotiate with a vending machine?
Who is most likely to bring a backup outfit to a very casual event?
Who is most likely to accidentally join the wrong queue and commit to it?
Who is most likely to discover a shortcut that takes longer?
Who is most likely to make a detailed plan for doing absolutely nothing?
Who is most likely to know the best thing on a menu without looking?
Who is most likely to take a board-game rule dispute to a professional level?
Who is most likely to have a carefully curated drawer full of chaos?
Who is most likely to return from the shops with everything except what they went for?
Who is most likely to turn a minor inconvenience into an excellent anecdote?
Who is most likely to become emotionally attached to a rented car?
Who is most likely to watch the credits to prove they recognised an actor?
Who is most likely to own a tool they have never used but frequently mention?
Who is most likely to put a meeting on the calendar for a friendship discussion?
Who is most likely to claim they are not hungry and eat half your food?
Who is most likely to arrive with a tote bag inside another tote bag?
Who is most likely to defend a terrible haircut for several weeks?
Who is most likely to find a good deal and make sure everybody hears about it?
Who is most likely to bring their own seasoning somewhere?
Who is most likely to organise the fridge at someone else’s house?
Who is most likely to have a nemesis who does not know they are a nemesis?
Who is most likely to be late because they stopped to help someone?
Who is most likely to answer a rhetorical question very seriously?
Who is most likely to keep a borrowed pen for the rest of their life?
Who is most likely to research a minor purchase for three weeks?
Who is most likely to take a restaurant recommendation as a personal responsibility?
Who is most likely to name their houseplants and give them personalities?
Who is most likely to have a favourite supermarket aisle?
Who is most likely to make a new group chat for a plan that already has a group chat?
Who is most likely to be unexpectedly excellent at karaoke?
Who is most likely to cheer the loudest for someone they met that evening?
Who is most likely to buy a souvenir too large to get home?
Who is most likely to read the instructions after confidently breaking something?
Who is most likely to send a correction to their own joke?
Who is most likely to turn up with snacks nobody asked for but everybody needed?
Who is most likely to make a hobby out of comparing phone plans?
Who is most likely to accidentally discover a hidden room in a hotel?
Who is most likely to ask for a discount with absolutely no embarrassment?
Who is most likely to take their own pillow on holiday?
Who is most likely to thank an automated announcement?
Who is most likely to know the exact walking time between two obscure places?
Who is most likely to have an emergency outfit in the boot of their car?
Who is most likely to turn a casual playlist into a three-act musical journey?
Who is most likely to give directions using shops that closed years ago?
Who is most likely to start a sentence with “quick question” and require a full meeting?
Who is most likely to keep the original packaging for every device they own?
Who is most likely to become friends with the wedding photographer?
Who is most likely to set three alarms and trust none of them?
Who is most likely to be suspiciously prepared for a power cut?
Who is most likely to convince the group to stay for one more game?
`,
  },
  {
    kind: "rather",
    heat: "chill",
    deep: false,
    text: `
Every restaurant knows your usual order|Every shop always has your size
Never have to fold laundry|Never have to decide what to cook
Your dreams get a comments section|Your thoughts get a customer-service hotline
Have a personal chef who only makes breakfast|Have a chauffeur who only drives at night
Always get the perfect haircut|Always find the perfect shoes
Every traffic light turns green for you|Every queue opens another checkout when you arrive
Be able to pause a conversation|Be able to add subtitles to any conversation
Your home cleans itself every night|Your errands finish themselves every weekend
Have a lifetime supply of fresh bread|Have a lifetime supply of excellent coffee
Every chair is slightly too high|Every table is slightly too low
Be able to silence any background noise|Be able to perfectly light any room
The best seat at every concert|The best table at every restaurant
Only travel with hand luggage|Only travel without advance bookings
Be brilliant at introductions|Be brilliant at graceful goodbyes
Every parcel arrives within an hour|Every customer-service issue resolves in one message
Your worst outfit becomes a fashion trend|Your worst joke becomes a popular catchphrase
Know exactly when to leave a party|Know exactly who to invite to one
Only buy things made in your favourite colour|Only buy things with unnecessarily good packaging
Everyone can hear your alarm tone|Everyone can see your browser-tab count
Live above a bakery|Live beside a quiet library
Have a remote control for the weather on walks|Have a remote control for background music in public
Every road trip has perfect snacks|Every flight has perfect legroom
Get a sincere compliment from a stranger every day|Get a sincere thank-you from someone you know every day
Have a talking fridge with opinions|Have a talking wardrobe with even stronger opinions
Eat everything with a tiny spoon|Drink everything from an oversized mug
Your phone always charges instantly|Your headphones never need charging
Be first to hear every new album|Be last to hear every spoiler
Have a completely accurate weather app|Have a completely accurate estimate of when your friends will arrive
Win free groceries but someone else writes the list|Win free clothes but someone else chooses the colours
Every lift plays your favourite song|Every hold line has a person who answers immediately
Be able to skip any awkward pause|Be able to replay any excellent comeback
Become famous for an accidental dance|Become famous for mispronouncing a very ordinary word
Spend a week in a house with no clocks|Spend a week in a house with no mirrors
Always remember where you parked|Always remember why you entered a room
Have a tiny cinema in your home|Have a tiny cafe in your home
Every cake looks terrible but tastes amazing|Every cake looks amazing but tastes ordinary
Every jacket has perfect pockets|Every pair of shoes is comfortable immediately
Your commute becomes a scenic walk|Your grocery trip becomes a pleasant boat ride
Know every person’s coffee order|Know every person’s karaoke song
Only take photographs on a disposable camera|Only listen to music on records for a year
Your laugh becomes a notification sound|Your sneeze becomes someone’s alarm tone
Have a kitchen twice the size|Have a balcony with a perfect view
Always sit beside a fascinating stranger|Always get a whole row to yourself
Be excellent at finding bargains|Be excellent at choosing gifts
Every hobby needs a uniform|Every hobby needs a dramatic stage name
Be followed by a very polite duck|Be occasionally visited by a very judgmental cat
Every invitation arrives handwritten|Every thank-you arrives as a tiny cake
Have perfect picnic weather every weekend|Have perfect sleeping weather every night
Every film is twenty minutes shorter|Every favourite book has one extra chapter
Discover a brilliant new cafe every month|Have one perfect cafe stay open for your entire life
`,
  },
];

export const extraPrompts: Prompt[] = packs.flatMap((pack, packIndex) =>
  pack.text
    .trim()
    .split("\n")
    .map((line, i) => {
      const text = line.trim();
      return {
        id: `pack-${packIndex}-${i}`,
        kind: pack.kind,
        heat: pack.heat,
        deep: pack.deep,
        text: pack.kind === "rather" ? "Would you rather…" : text,
        ...(pack.kind === "rather"
          ? { options: text.split("|") as [string, string] }
          : {}),
      };
    }),
);
