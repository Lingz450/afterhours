// Original Afterhours questions. Stable IDs preserve each account's history.
import expansion from "./connection-expansion.json" with { type: "json" };
const packs = {
  knowme: {
    chill: `
What would I pick for an unexpected free afternoon?|A long walk~A good film~Trying a new place~Doing absolutely nothing
Which small gift would make my day?|My favourite snack~A handwritten note~Something useful~A surprise experience
How do I choose a restaurant?|Read every review~Follow the smell~Ask a friend~Order my usual
Which seat would I claim on a trip?|Window~Aisle~Front seat~Anywhere with legroom
What am I most likely to photograph?|The food~The view~My people~Something that made me laugh
What would I save first from a messy desk?|My notebook~My headphones~My mug~The one important receipt
Which sound helps me relax?|Rain~Music~Waves~Quiet
What kind of museum would I enjoy most?|Art~Science~History~Something wonderfully strange
How would I spend a little extra cash?|Save it~Eat well~Buy something I've wanted~Treat someone
Which breakfast fits me best?|Something sweet~Something savoury~Just a drink~Whatever is available
What usually makes me late?|Getting ready~Losing something~One more task~The journey
Which game-night role is most like me?|Rule reader~Quiet strategist~Cheerleader~Playful troublemaker
What would I bring to a picnic?|The main food~A great playlist~A useful blanket~More snacks than needed
What would I rather learn in one lesson?|Cooking~Dancing~Photography~A new language
How do I like a new song?|Lyrics first~Beat first~The mood~Who shared it
What do I do with a spare notebook?|Make lists~Write ideas~Save it for something special~Start it and forget it
Which outing would I choose on a rainy day?|A bookshop~A cosy cafe~The cinema~Stay home
What kind of surprise do I enjoy?|A tiny thoughtful one~A planned day out~A big celebration~A heads-up first
What would I do at a street market?|Taste something~Look at handmade things~Hunt a bargain~Watch the people
Which would I happily collect?|Books~Plants~Memories from trips~Nothing that needs dusting
What do I usually do after a great film?|Read about it~Talk about it~Find another like it~Sit with the ending
What makes a room feel welcoming to me?|Warm light~Good company~Comfortable seats~Something good cooking
Which habit sounds most like me?|Finish what I start~Try several things~Plan before starting~Start and figure it out
What would I choose for a quiet celebration?|A favourite meal~A small gathering~A short trip~A peaceful night in`,
    bold: `
What is hardest for me to say out loud?|I need help~I was wrong~That hurt~I want something different
What would I do after an awkward first impression?|Laugh about it~Explain myself~Make a second attempt~Give it time
Which kind of compliment stays with me?|You made me feel safe~You are interesting~You are reliable~You make me laugh
What is my first response to a difficult decision?|Research~Talk it through~Trust my instinct~Sleep on it
What would make me leave a conversation?|Being dismissed~Cruel humour~Constant interruptions~Pressure to agree
How do I prefer to repair a disagreement?|Talk soon~Cool down first~Write it out~Start with a kind gesture
What kind of risk would I take first?|Creative~Career~Travel~Telling someone how I feel
What do I most want people to understand about me?|My intentions~My boundaries~My sense of humour~My need for space
When do I feel most confident?|Doing something I know~Helping someone~Trying something brave~Being accepted as I am
Which thing do I find hardest to let go of?|A plan~An old mistake~Someone's opinion~An unfinished conversation
What would make me proud of a friendship?|Honest feedback~Showing up consistently~Shared adventures~Respecting each other's growth
Which apology would mean most to me?|Naming the hurt~Listening without defence~Making a change~Giving me time`,
    afterdark: `
What helps me feel comfortable with flirting?|Gentle humour~Clear interest~A slow pace~Being asked what I like
Which kind of date feels most intimate to me?|Talking somewhere quiet~Cooking together~A slow dance~A thoughtful surprise
How would I prefer someone to ask about a kiss?|Ask directly~Make it playful~Talk about comfort first~Let me bring it up
What matters most before a conversation gets sexual?|Mutual interest~Privacy~Clear boundaries~Knowing we can stop
Which kind of affection am I most likely to welcome?|Holding hands~A hug~A kiss~Ask me in the moment
How do I prefer to talk about what I enjoy?|Plainly~With a little humour~Slowly over time~Only when I start the topic
What would make romantic attention feel thoughtful?|Remembering a detail~Checking my comfort~Making time~Saying what they appreciate
What would I want after an intimate conversation?|A gentle check-in~A little space~Something light and funny~More conversation
Which pace would I choose when meeting someone new?|Very gradual~A little spontaneous~Talk about it together~It depends on my comfort
What helps me say no without awkwardness?|A calm response~No repeated asking~An easy change of topic~All of these
What makes a private date feel relaxed to me?|A familiar place~A plan we both chose~No expectations~An easy way to leave
What would I prefer when our romantic moods differ?|Say it kindly~Suggest another way to connect~Give each other space~Ask what feels good today`,
  },
  together: {
    chill: `
We get one completely free evening. Where are we going?|A tiny restaurant~A long walk~A film at home~Somewhere neither knows|What would make that evening feel like ours?
Our shared playlist needs a first track. What matters most?|A memory~A danceable beat~Lyrics we love~Something new|What song would you actually put on?
We have a small reason to celebrate. What is our move?|Cook something good~Go out for a treat~Call our people~Enjoy a quiet moment|What everyday win deserves more celebration?
We can learn something together. What do we try?|A recipe~A dance~A language~A practical skill|What would make being beginners fun?
We find a free weekend. What is the plan?|A little adventure~A slow stay at home~Visit friends~No fixed plan|How much planning would help us both enjoy it?
We are sharing a meal. What makes it special?|Making it together~Unhurried conversation~Trying a new taste~A familiar favourite|What meal would you love us to share?
We are picking a film. How do we decide?|Take turns~Find a shared favourite~Try a random choice~Talk until one sounds right|What would be a fair way to handle different tastes?
We want a small shared tradition. Which one?|A weekly walk~A monthly new place~A regular check-in~A shared playlist|How could we make it easy to keep doing?
We have a long journey. What keeps us happy?|Music~Good conversation~Companionable quiet~Plenty of snack stops|What helps you feel comfortable on a trip?
We are making a shared space feel like home. What comes first?|Warm lighting~Good food~Personal touches~Somewhere to unwind|What makes a place feel safe and welcoming to you?
We want to cheer someone up. What would we offer?|Practical help~Something funny~Time to listen~A small treat|How do you like people to support you?
We are choosing a new hobby. What pulls us in?|Making something~Moving our bodies~Solving something~Exploring somewhere|Which version would you genuinely try?
We are spending a little shared money on fun. What wins?|An experience~A good meal~Something useful together~Save for a bigger plan|What would feel worth it to both of us?
We have a slow Sunday morning. What is the mood?|Music and breakfast~A walk outside~Stay cosy~A little solo time first|How would you balance together time and your own space?
We are taking a photo to remember today. What is in it?|Our faces~The place~A funny detail~No photo, just the memory|Which moments do you like to keep private?
We need a friendly competition. What are we playing?|A quiz~A card game~A silly challenge~Something cooperative instead|What makes competition enjoyable for you?
We get to plan a picnic. Which job would we share first?|Picking the spot~Making the food~Choosing the music~Inviting people|What would each of us happily take charge of?
We have one hour without phones. What do we do?|Talk~Walk~Make something~Rest together|What usually takes your attention away from good company?
We are choosing a souvenir. What feels meaningful?|A photo~A small handmade thing~A shared joke~A story to tell|What memory would you like to make together?
We want a lighter day after a hard week. What would help?|Fewer plans~A change of scene~Something playful~A little extra care|What is one small thing we could do for each other?
We have different tastes in food. How do we order?|Share a few dishes~Choose separately~Take turns choosing~Find a new middle ground|Where do you enjoy being different from someone?
We are welcoming a new person into our circle. What do we do?|Ask easy questions~Find a shared interest~Offer a little help~Give them time|What helps you feel included when you are new?
We are planning a tiny surprise for each other. What is the rule?|Keep it simple~Make it personal~Ask for hints~No surprises without warning|What is a thoughtful gesture someone once made for you?
We want to finish tonight well. What is the last move?|Say what we enjoyed~Make a next plan~Share one more story~A warm goodnight|What would you like to carry into our next conversation?`,
    bold: `
We have disagreed. What should happen first?|A pause~Each person gets heard~Name the real issue~Reassure each other|What does a helpful pause look like to you?
One of us needs space. How should we handle it?|Agree when to reconnect~Say what we need~Offer quiet company~Let the person lead|How can space feel caring rather than uncertain?
We are making an important plan. What matters most?|Honesty about limits~Equal say~Clear practical steps~Room to change our minds|Where would you need flexibility?
We notice something has changed between us. What do we try?|A direct check-in~A shared activity~Ask for more time~Talk about expectations|What is an easy way for someone to check in with you?
We want to show up reliably. What counts most?|Keeping small promises~Being available to listen~Helping when it matters~Communicating changes|What kind of consistency means something to you?
One of us feels misunderstood. What would help?|Ask before assuming~Repeat what we heard~Listen without fixing~Give a concrete example|What do people often get wrong about you?
We have different social batteries. What is fair?|Plan recovery time~Sometimes go separately~Agree an exit signal~Check in as we go|How do you know when you need quiet?
We want an honest boundary conversation. Where do we start?|What feels comfortable~What is off limits~How to speak up~How to respond kindly|What helps you say a boundary clearly?
We are facing an uncertain future. What can we offer?|Practical planning~Reassurance~Patience~Honesty about what we know|What kind of support helps when there is no clear answer?
We want to repair a small hurt. What would matter most?|A specific apology~A genuine listen~A different action~Time without pressure|How do you recognise a sincere repair?
We are sharing something vulnerable. What is the agreement?|No teasing~No sharing it elsewhere~No advice unless asked~We can pause anytime|Which agreement would help you open up?
We want room to grow. What should we protect?|Separate interests~Shared curiosity~Honest feedback~Freedom to change|What part of yourself do you want more room for?`,
    afterdark: `
We are deciding whether to flirt. What should guide us?|Clear mutual interest~A gentle question~An unhurried pace~Keeping it friendly today|How can someone check your interest without pressure?
We are planning a romantic evening. What matters first?|Privacy~Shared expectations~A comfortable setting~An easy way to change plans|What would make you feel free to say what you want?
We want to talk about affection. What is the best opener?|Ask what feels welcome~Share a preference~Name a boundary~Keep it light first|What kinds of affection are comfortable to discuss today?
Our romantic moods do not match tonight. What do we choose?|Say it warmly~Find another way to connect~Have some space~Make no assumptions|What would a caring response to not tonight sound like?
We are considering a first kiss. What helps most?|A direct ask~A relaxed pause~Talking about comfort~Waiting for another day|What would make that moment feel mutual?
We are discussing sexual preferences. What is our ground rule?|No judgement~No obligations~No sharing outside the room~We can stop the topic|Which ground rule would you want to say out loud?
We want to check in after intimacy. What would feel caring?|A conversation~A little reassurance~Quiet closeness~Space with a kind check-in|How can someone ask what you need afterwards?
We are choosing how much to share online. What is our approach?|Ask every time~Keep it private~Agree clear limits~Share only ordinary moments|What should someone always ask before posting?
One of us changes their mind during a romantic moment. What happens?|Stop and listen~Offer reassurance~Change the activity~Ask what feels comfortable now|What response would help someone feel respected?
We want to build trust around desire. What matters most?|Being able to say no~Being honest about interest~Not keeping score~Moving at a shared pace|How can we leave room for changing feelings?
We are spending private time together. What sets the tone?|A clear conversation~A comfortable plan~Small thoughtful gestures~No expectations|What would make private time feel relaxed rather than loaded?
We want chemistry without pressure. What could we try?|A playful conversation~A shared activity~A small compliment~Simply getting to know each other|What kind of connection would you enjoy exploring today?`,
  },
};
const originalCards = Object.entries(packs).flatMap(([kind, heats]) =>
  Object.entries(heats).flatMap(([heat, text]) =>
    text
      .trim()
      .split("\n")
      .map((line, i) => {
        const [question, choices, followUp] = line.split("|");
        return {
          id: `connection-${kind}-${heat}-${i + 1}`,
          kind,
          heat,
          text: question,
          options: choices.split("~"),
          followUp: followUp ?? "What is the story behind your answer?",
        };
      }),
  ),
);
export const connectionCards = [...originalCards, ...expansion];
