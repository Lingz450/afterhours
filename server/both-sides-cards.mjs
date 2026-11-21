// Both Sides cards. Original questions; stable IDs preserve each account's history.
// Each card is read about either player. Stems use {who} ("you" or the partner's
// name, only ever as the object of a verb or preposition) and {whose} / {Whose}
// ("your" or "Jules's"). Options carry no pronouns, so they fit either person.
// Line format: stem|option A~option B~option C~option D|follow-up
const packs = {
  chill: `
Which texting habit fits {who} best?|Types, deletes, retypes the same line~Sends five short texts instead of one~Reads the message, then forgets to reply~Replies instantly, even mid-task|What’s a text you almost sent but didn’t?
How would you describe {whose} emoji use?|One trusty emoji, used constantly~Whole paragraphs of tiny pictures~Almost none, just punctuation~Only the crying-laughing one|Which emoji means the most between you two?
Pick the phone habit that sounds most like {who}.|Scrolling during a movie~Checking it every five minutes~Leaving it face down across the room~Charging it at two percent, again|When do you two actually put the phones away?
When a group chat blows up, what’s the move for {who}?|Mutes it within minutes~Reads every single message~Replies to something from three hours ago~Sends one thumbs up and leaves|Which group chat do you secretly love?
Complete this: a missed call from {who} usually means…|A pocket dial~Something funny to share~A question that could have been a text~Just wanting to hear a voice|What’s the strangest call you’ve ever answered by mistake?
When is a voice note better than a text from {who}?|When the story is too long to type~When hands are full~Never, typing is perfectly fine~When a laugh needs to be heard|What’s the best voice note you’ve ever received?
Honestly, the typical reply time for {who} is…|Within a minute~After the current episode ends~Sometime tomorrow, with an apology~Depends entirely on the topic|How long is too long to wait for a reply?
{Whose} phone battery is usually…|Full and smug~Hovering at a nervous twenty percent~Dead by dinner~Mysteriously fine, never charged|What’s the longest you’ve survived on one percent?
Imagine an embarrassing autocorrect fail from {who}. What comes next?|Sends a correction right away~Laughs and lets it ride~Pretends it was on purpose~Blames the phone loudly|What’s the funniest autocorrect fail you remember?
Late at night, {whose} texting is mostly…|Wide awake and chatty~Sleepy one-word answers~Missing, phone already on silent~Random thoughts with no context|What’s the oddest late-night text you’ve sent?
Spot the phrase that shows up in {whose} texts too often.|Haha, same~Running five minutes late~Sorry, just seeing this~Be right there|What phrase do you wish more people would text?
Buried on {whose} phone is a very old unread alert. What is it?|A shopping app alert~A group chat from last year~An email from the dentist~A game reminder, still waiting|What notification would you delete right now?
An unknown number rings {who}. What’s the usual response?|Answers with a cautious hello~Lets it go to voicemail~Googles the number first~Declines, then waits for a text|Who was the last surprise caller that made you smile?
Spelling-wise, {whose} texting is best described as…|Perfect punctuation, always~No capital letters, ever~Random extra letters for emphasis~Abbreviates everything possible|What shorthand do you two use that nobody else gets?
Pick the screen-time confession that fits {who}.|Just one more video, three hours ago~Reading the news, then suddenly shopping~Looking up one fact, then forty tabs~Playing a puzzle game in secret|What rabbit hole did you fall down recently?
{Whose} lock screen would most likely show…|A pet or a plant~A scenic landscape~A favorite person~The factory default image|If you picked a new lock screen together, what would it show?
For {who}, waiting in line without a phone feels…|Peaceful, oddly enough~Like people-watching and daydreaming~Mildly itchy, hands fidgeting~Like instant panic|What do you do when you’re early and bored?
What’s {whose} technique for ending a phone call?|Hangs up mid-goodbye~Says bye six times~Talks for hours past the goodbyes~Vanishes with a quick gotta go|Who in your life takes forever to hang up?
Ringtone choice says plenty about {who}. Which is it?|Factory default, never changed~A catchy song, always the same~Silent, always on vibrate~A weird sound that startles everyone|What ringtone would make you laugh out loud?
Which morning mood fits {who} best?|Up before the alarm, cheerful~Snoozes the alarm four times~Silent until the coffee kicks in~Chatty and loud by seven|What would a perfect lazy morning look like for you two?
Every morning, {whose} alarm routine looks like…|One alarm, instant rise~A staircase of alarms, ten minutes apart~Phone across the room on purpose~No alarm, just vibes and luck|What did you almost miss by sleeping in?
How would you describe {whose} bedtime routine?|Clockwork, same steps nightly~Scrolling until eyes close by themselves~Falling asleep on the couch first~Starting a new show at midnight|What small ritual helps you wind down best?
What’s it like sharing a couch blanket with {who}?|A cozy furnace, always warm~Cold feet in a surprise attack~A blanket thief, no questions asked~Asleep within ten minutes|What’s your ideal cozy night in, start to finish?
{Whose} first move after waking up is usually…|Checking the phone~Finding coffee or tea~Stretching and staring at the ceiling~Pulling the covers back over|What’s the first thing you’d change about your mornings?
Which weekend morning sounds most like {who}?|Out of bed with a plan~Pancakes and slow music~Not before ten, thanks~Errands done by nine, smugly|What would your dream weekend morning include?
What’s {whose} relationship with being on time?|Early, with time to spare~Exactly on time, somehow~Fashionably ten minutes late~Always one more thing to grab|What’s the most dramatic rush out the door you’ve had?
Which lazy Sunday plan has {whose} name written all over it?|A long walk and a snack~Couch, blanket and a long show~A big cleaning spree, then rest~A spontaneous trip somewhere nearby|What lazy day tradition should you two start?
A perfect weeknight for {who} would be…|Takeout and a movie~Cooking slowly with music playing~A walk, then an early night~A game, a puzzle or a hobby|Which weeknight would you protect from all plans?
What’s {whose} strategy on freezing mornings?|Leaps out and gets it over with~Inches out one limb at a time~Stays put until absolutely forced~Wraps in a blanket and shuffles around|What cozy reward makes cold mornings okay?
Which shower style sounds like {who}?|Ten-minute efficient rinse~Long, steamy, deep thoughts~Singing loudly with no shame~Cold blast to wake up|What song would you both pick for the shower?
What’s {whose} energy like at the end of a long day?|Second wind, suddenly productive~Asleep on the sofa by nine~Wired and ready to chat~Silent, fed and horizontal|What’s the best way to recharge after a draining day?
Picture {who} stuck in slow morning traffic. Which mood is it?|Calm, podcast on~Impatient, tapping the wheel~Singing at full volume~Planning the whole day in silence|What soundtrack makes a slow trip better?
Pick the breakfast habit that matches {who}.|Skips it, runs on coffee~Same breakfast every single day~Big, slow weekend spread~Eats it standing at the counter|What breakfast would make any morning better?
What’s {whose} Sunday evening mood like?|Calm and prepared for the week~A creeping case of Sunday dread~Last-minute chores everywhere~Squeezing in one more fun thing|What would make Sunday nights feel better?
Around {who}, a quiet evening usually turns into…|An accidental deep conversation~A show marathon~A snack mission~A sudden reorganizing project|What’s the best accident that ever happened on a quiet night?
Which time of day brings out the best in {who}?|Early morning, peaceful and fresh~Lazy midday sunshine~Golden late afternoon~Midnight, when the brain wakes up|When do you two have your best conversations?
Open {whose} bag on a normal day and you’ll find…|Everything, plus snacks~Phone, keys, wallet, done~Three chargers and a book~Whatever was nearest the door|What item do you never leave home without?
What’s it like choosing a restaurant with {who}?|Quick, confident pick~Endless anything-is-fine answers~Reading every review twice~A last-second change of heart|What’s the best meal you found by accident?
Which kitchen role suits {who} best?|Head chef, orders given~Sous chef, follows the recipe~Taste tester, hovering nearby~Dishwasher, happily out of the way|What’s the best meal you two have cooked together?
How would you describe {whose} cooking?|Reliable, same recipes for years~Surprisingly gourmet~Creative, with the odd disaster~Mostly assembly, very little cooking|What dish should you two learn together?
Which pizza order sounds like {who}?|Plain cheese, no debate~Loaded with every topping~One weird topping, defended fiercely~Half and half, to be fair|What food opinion will you defend forever?
{Whose} approach to leftovers is…|Eaten next day, happily~Forgotten at the back of the fridge~Better than the original meal~Sneaked at midnight, straight from the container|What leftover do you secretly look forward to?
What’s {whose} heat tolerance at the dinner table?|Mild only, please~Medium, with a little bragging~Painfully spicy, loves it~Sweating, crying, ordering more|What’s the spiciest thing you’ve survived?
At any restaurant, the safest bet for {whose} order is…|The same favorite, always~Whatever sounds weirdest~Something to share with the table~Whatever the server recommends|What dish do you always regret not ordering?
Snack time with {who} usually looks like…|Grazing constantly, all day~Planned portions, very civilized~Raiding the cabinet at midnight~Stealing from other people’s plates|What snack always appears when you two watch something?
Name the hot drink order that sounds like {who}.|Plain and strong, no fuss~An elaborate custom order~Tea, with the proper ritual~Whatever is cheapest, honestly|What’s your ideal cozy drink on a rainy day?
If dinner were left entirely to {who}, what would appear?|Pasta, probably~A takeout menu~A freezer meal, heated up~Cereal, with confidence|What’s the easiest dinner that still feels special?
Pick the grocery store behavior that fits {who}.|Sticks to the list, strictly~Wanders every aisle, loving it~Grabs random snacks, no plan~Forgets the main item, every time|What’s the one thing you always add to the cart?
When it comes to new foods, {whose} motto is…|Always first to try anything~Cautious, but willing to taste~Loyal to old favorites~Tries it only if someone else does|What’s the strangest food you’ve ever enjoyed?
Dessert-wise, {whose} sweet tooth craves…|Chocolate, no questions~Fruity and fresh~Something warm and gooey~Savory instead, thanks|What dessert could end any argument?
How would you describe {whose} pace at the dinner table?|Finishes first, every time~Slow, savoring each bite~Talks so much the food gets cold~Narrates each bite like a critic|What’s the best dinner conversation you’ve had?
Between {who} and the microwave, the relationship is…|Best friend, used daily~Only for reheating, nothing more~Small explosions, usually of soup~Suspicious, and loyal to the stove|What kitchen gadget could you not live without?
If a picnic had a job waiting for {who}, what would it be?|Packs the whole basket~Brings one forgotten item~Finds the perfect spot~Eats first, helps later|What’s on the menu for your dream picnic?
When a menu is huge, what’s {whose} strategy?|Scans once, picks fast~Asks the server for tips~Reads it cover to cover~Orders what the next table has|When did a menu last surprise you?
Complete this: food from {whose} kitchen is usually…|Simple and comforting~Fancy and photogenic~Salty, or maybe spicy~A creative experiment|What’s the best thing you’ve ever eaten at home?
Share fries with {who} and expect someone who…|Offers the whole bag~Counts out a fair share~Guards every last one~Quietly takes the biggest ones|What’s the one food you’d fight for?
The joke that lands best with {who} is…|A pun, with groans guaranteed~Dry one-liners, barely a smile~Absurd stories, told with passion~Gentle teasing among friends|What’s the funniest thing you two have ever laughed at?
Describe the sound of {whose} laugh.|A quiet wheeze, barely audible~A loud, booming burst~A silent shake with no sound~A snort, followed by embarrassment|What makes you both laugh until it hurts?
In a friendly argument, {whose} banter style is…|Calm logic, pointed questions~Dramatic speeches, full gestures~Quick comebacks, always ready~Quiet sighs that say everything|Which argument between you two ended up funny later?
In a group, which joke role belongs to {who}?|Starts the jokes~Finishes the jokes~Laughs the loudest~Explains the joke afterward|Who in your circle is the funniest, and why?
If a comedy special had {whose} name on it, what’s the title?|Tiny Disasters, Big Laughs~Snacks and Strong Opinions~Dry Wit, Wet Socks~Almost Always On Time|What would your joint comedy show be called?
A truly terrible pun lands on {who}. What’s the reaction?|A groan, then a grin~Total silence, stone face~Instant counterattack with a worse one~Laughing way too hard|What’s the worst pun you can think of?
{Whose} impressions are usually…|Spot on and unsettling~Not good, but committed~Limited to one single voice~Never attempted, thankfully|Which impression would you ask for on demand?
When {whose} joke falls flat, what happens next?|Repeats it, louder~Laughs at the silence~Explains it carefully~Changes the subject smoothly|Which joke flopped but is now legendary?
Game night brings out {whose} inner…|Fierce competitor, takes notes~Chatty distraction, loses happily~Rules lawyer, reads every card~Snack supplier, barely plays|What game would you two never tire of?
Choose the nickname style that suits {who}.|Sweet and simple~Hilariously unflattering~A running joke only two people get~A fancy title, used mockingly|Which nickname started as a mistake?
Picture a staring contest with {who}. What happens?|Calm, unblinking, a little scary~Cracking up within seconds~Lasting forever, pure stubbornness~Blinking early and blaming dry eyes|What silly contest would you two enter?
{Whose} signature dance move is…|The shoulder shimmy~The awkward shuffle~The full-body wave~Standing still, nodding slowly|What song gets you both dancing in the kitchen?
The perfect comedy night for {who} would feature…|Dry, witty satire~Slapstick chaos~Clever sitcom banter~Cringe comedy, hiding behind a pillow|What show can you two quote line by line?
Toward a friendly competition, {whose} attitude is…|Ruthless, with a victory dance~Relaxed, happy to lose~Rule-bending, in a charming way~Declares a moral victory either way|What contest should you two settle once and for all?
Complete this: {whose} funniest quality is…|Dramatic reactions to tiny things~Perfectly timed one-liners~Total commitment to bad ideas~Random facts nobody asked for|What’s a moment you still laugh about?
Storytelling-wise, {whose} style is…|Every detail, plus tangents~Short and punchy, straight to the end~Acts out every character~Forgets the ending, then laughs|What story do you two tell most often?
Cast {who} in a cartoon. Which character fits?|The clumsy hero~The sarcastic sidekick~The wise, sleepy mentor~The chaotic one with ideas|Which cartoon would you two star in?
Pick the sound effect that follows {who} into a room.|A triumphant trumpet~A gentle sitcom laugh track~A record scratch~A dramatic gasp from the crowd|What entrance music would you choose for yourself?
Laundry day with {who} usually means…|Folding everything instantly~A chair holding the clean pile~Living from the basket until empty~Waiting until nothing fits|What chore would you happily swap for another?
Dishes after dinner: {whose} style is…|Washing up right after eating~Letting everything soak overnight~Stacking until it becomes a crisis~Loading the dishwasher like a puzzle|What’s the best thing about a clean kitchen?
How would you describe {whose} ideal level of tidy?|Hotel-ready at all times~Neat surfaces, messy drawers~Organized chaos, knows where everything is~Cozy clutter, all good|Where does mess pile up fastest for you two?
Where in the home do {whose} things tend to pile up?|The kitchen counter~The sofa or armchair~The bedroom floor~The entryway, by the door|What’s the most random pile in your place?
On thermostat duty, {whose} philosophy is…|Warm and toasty, always~Cool and crisp, windows open~Always adjusting, never satisfied~Layers on, dial untouched|What’s the perfect room temperature, really?
Sharing the remote with {who} usually means…|Smooth, shared decisions~A scrolling marathon with no pick~A captain running the whole show~A nap with the remote in hand|What show would you watch on repeat together?
Give {who} a houseplant and it will be…|Thriving, practically a jungle~Surviving through sheer luck~Fake, and proud of it~Watered on a strict schedule, with notes|What would you name a plant you two share?
Open one drawer to learn the most about {who}. Which?|The junk drawer, full of mysteries~The sock drawer, perfectly sorted~The snack cabinet, rarely restocked~The one that won’t fully close|What strange item lives in your junk drawer?
How often is the bed made by {who}, honestly?|Every morning, no exceptions~Only when guests are coming~Pulled up loosely, counts as made~What bed-making? Never|What’s a household rule you two disagree on?
Cleaning mode for {who} looks like…|Music on, sleeves up, unstoppable~Tidying in tiny bursts~Cleaning only when stressed~Cleaning the whole place before guests|What’s the best playlist for chores?
Complete this: {whose} favorite spot at home is…|The sofa, in the usual corner~The kitchen, near the snacks~The bed, with a pile of pillows~Somewhere sunny by a window|What makes a spot feel like home?
When a spider shows up, {whose} reaction is…|Calmly relocates it~Calls for backup immediately~Watches from across the room~Names it and lets it stay|What’s the bravest thing you’ve done at home?
Listen near {whose} corner of the home. The usual noise is…|Music, humming and clanging~A video playing on loop~Complete, peaceful silence~Muttering at a screen|What sound instantly feels like home to you?
How would you rate {whose} skill with furniture assembly?|Confident, ignores the manual~Reads every step twice~Ends up with spare screws~Calls a friend, no shame|What’s the funniest DIY fail you remember?
Inside the front door, {whose} shoes usually end up…|Neatly lined up~Kicked off wherever~Left as a hallway trip hazard~Carried to the bedroom somehow|What’s the one house rule you’d never break?
Light up {whose} living room. Which mood wins?|Bright overheads, nothing hidden~Warm lamps and a soft glow~Fairy lights in a cozy corner~Screen glow only|How would you light your dream room?
In the apartment hallway, which neighbor role fits {who}?|Waves to everyone, knows names~Nods politely, keeps moving~Dodges small talk in the hallway~Borrows sugar, returns cookies|What’s the best neighbor story you have?
If {whose} space were a movie set, what would it be?|A tidy minimalist showroom~A busy workshop~A cozy library cave~A lively thrift shop|What decor item tells your story best?
{Whose} go-to fidget is…|Tapping fingers on anything~Clicking a pen nonstop~Twirling hair or a ring~Bouncing a leg under the table|What small habit of a loved one makes you smile?
Hidden talent alert: {whose} secret skill is…|Remembering useless trivia~Doing a spot-on accent~Wiggling ears or eyebrows~Finding lost items in seconds|What’s a talent you two should show off?
Navigation-wise, {whose} sense of direction is…|A perfect inner compass~Fully dependent on the map app~Confident, wrong, and still proud~Friendly with every wrong turn|What’s your best wrong-turn story?
Once rain starts falling, {whose} reaction is…|Dances outside, happily~Complains but secretly loves it~Hides indoors with tea~Forgets the umbrella, every time|What’s the best rainy-day memory you share?
Pick the tiny annoyance most likely to bug {who}.|Loud chewing~Slow walkers~Cabinet doors left open~Half-finished glasses everywhere|What tiny annoyance can you laugh about now?
On the couch, {whose} guilty-pleasure TV habit is…|Reality shows, shamelessly~Same comfort show, rewatched~Documentaries about random topics~Cartoons, no apologies|What show would you recommend to anyone?
Right now, which hobby phase would suit {who}?|Baking sourdough~Learning an instrument~Running, then stopping, then running~Collecting something odd|What hobby would you two try together?
When a trend goes viral, {whose} move is…|First to try everything~Waits, then quietly joins in~Ignores the whole thing~Hears about it months later|What trend would you happily skip?
On a long road trip, {whose} natural role is…|Navigator, with strong opinions~DJ, in total control~Snack manager, in the back~Napper, wakes at every stop|What’s the ideal road trip soundtrack?
One tiny indulgence stands out for {who}. Which one?|A long, hot bath~A fresh notebook~A quiet coffee alone~A favorite song on repeat|What tiny luxury should you two enjoy more often?
Secretly, {whose} hidden collection would be…|Mugs, with clear favorites~Souvenirs from every trip~Free pens and receipts~Unread books, patiently waiting|What have you kept for no good reason?
Animal spirit check: {whose} daily energy is…|A cat, napping on schedule~A dog, thrilled about everything~An owl, wide awake at night~A squirrel, busy and distracted|What animal would be the mascot for you two?
Cue {whose} favorite song. What happens next?|Turns it up, sings loudly~Hums quietly, smiling~Tells everyone the backstory~Skips ahead to the chorus|What song instantly takes you somewhere?
Tech-wise, {whose} luck is best summed up as…|Everything works first try~Printers sense fear~Always stuck on hold with support~Fixed by turning it off and on|What tech disaster still makes you laugh?
In a store, which shopping style matches {who}?|In and out, list in hand~Browses for hours, buys nothing~Compares every price twice~Falls for a random impulse item|What store could you wander for hours?
Suggest a last-minute plan to {who}, and the answer is…|Always up for it~Needs at least a day’s notice~Says yes, then regrets quietly~Plans the spontaneity itself|What’s the most spontaneous thing you’d love to do?
Strangers meeting {who} usually get a first impression of…|Warm and friendly~Quiet and reserved~Funny straight away~Hard to read at first|How did your first impression of each other change?
Name the harmless time-waster that suits {who}.|Rearranging apps for no reason~Reading reviews of things never bought~Videos about how things are made~Rewatching the same favorite clip|What rabbit hole did you fall down lately?
Which kind of vacation fits {who} best?|Beach chair and a good book~A packed itinerary, hour by hour~Wandering with no plan at all~A quiet cabin far from everything|Where would you two go if money were no object?
Settle in for a long car ride with {who}. What’s the vibe?|A perfect playlist, zero complaints~Snack stops every hour~Constant opinions about the route~Asleep before the first exit|What’s the best road trip memory you share?
{Whose} packing style is best described as…|Everything folded and labeled~Thrown together at the last minute~Way too many outfits~One small bag, somehow enough|What’s the one item you never leave home without?
Pick the airport habit that fits {who}.|Arriving hours early~Sprinting to the gate~Browsing every shop twice~Napping on the floor by the gate|What’s the most chaotic travel day you’ve had?
A surprise getaway is booked for {who}. What does it look like?|A cozy cabin weekend~A day trip somewhere new~A city break with great food~A beach escape with no schedule|What would the first morning of that trip look like?
When a travel plan falls apart, what’s {whose} first move?|Laughs and improvises~Opens six apps to rebook~Finds the nearest good restaurant~Goes quiet, then bounces back|When did a plan going wrong turn into a great story?
How would you describe {whose} vacation photo habits?|Hundreds of nearly identical shots~One blurry sunset~Mostly pictures of food~Hardly any, just soaking it in|Which trip memory makes you both smile every time?
For {who}, the best part of a hotel room is…|The giant, fluffy bed~The view from the window~The tiny free toiletries~A place to drop everything|What small comfort makes any place feel like home?
The souvenir most likely to land in {whose} suitcase is…|A magnet for the fridge~A local snack~Something handmade by a stranger~Nothing, just memories|What’s the best souvenir either of you ever brought home?
Pick the travel role that suits {who} best.|Official navigator~Snack supplier~Reservation booker~Chief photographer|Which job would you hand to your partner on your next trip?
Sitting next to {who} on a plane means…|Great conversation for hours~A movie marathon with shared snacks~A quiet nap with a pillow fort~Constant window-seat negotiations|How do you two like to pass a long flight?
Book a mystery destination for {who}. How does it land?|Pure thrill from the start~Excited, but needs one hint~Needs the full itinerary immediately~Would love it after a snack|When have you two said yes to something unplanned?
Pick the adventure that sounds the most like {who}.|Zip-lining over a jungle~A night market food crawl~A sunrise hike with coffee~Getting happily lost in an old town|Which adventure is still on your shared wish list?
In a brand-new city, what tops {whose} to-do list?|A famous landmark~The best local bakery~A neighborhood full of street art~A comfy bench for people-watching|What’s the first thing you’d do in a new place together?
Rain on vacation turns {whose} mood…|Cozy and perfectly happy~Restless within an hour~Museum and cafe mode~A movie marathon in the hotel room|What’s the best rainy-day plan you’ve ever made?
On a group trip, {whose} superpower is…|Finding hidden gems~Spotting great deals~Keeping everyone on schedule~Staying cheerful through delays|What’s one place you’d love to plan together?
Finish the sentence: a perfect day trip with {who} includes…|A scenic drive with snacks~A tiny town with one great diner~A long walk and no destination~A new view and a slow lunch|What would the soundtrack for that day be?
If a plane ticket appeared for {who} tomorrow, where would it lead?|A sunny island~A snowy mountain village~A historic European city~A buzzing skyline city|What’s the story behind your dream destination?
{Whose} favorite thing to splurge on is…|Great food~Cozy clothes~Gadgets and gear~Experiences over things|What’s the best splurge you never regretted?
Peek into {whose} grocery cart. What’s inside?|Healthy staples and a plan~Snacks, snacks, and more snacks~Whatever happens to be on sale~Fancy cheese and mystery items|What’s the one food item you always buy?
Pick the sale rack that would stop {who} in the aisle.|A wall of sneakers~Shiny kitchen gadgets~Shelves of books~Cozy blankets|What’s something you bought just because it was on sale?
When a "limited edition" label appears, what happens to {whose} willpower?|Holds firm, no problem~Cracks within seconds~Needs a long debate first~Wobbles, then recovers|What’s something you almost bought and are glad you skipped?
How would you describe {whose} relationship with a budget?|Strict and color-coded~Loose and flexible~A rough guess in a notes app~Mostly a pleasant idea|What money habit would you like to build together?
After a big weekend, {whose} bank app would say…|Mild alarm~A polite eyebrow raise~A happy confetti animation~Total silence|What weekend was worth every dollar?
At the free sample stand, what’s {whose} style?|Takes one and moves along~Circles back for seconds~Chats with the whole sample stand~Turns it into a full lunch|What’s the best free thing you ever scored?
What does {whose} coffee order say about spending?|Simple and cheap~Fancy with extra syrup~Homemade, always~Whatever sounds fun today|What little daily treat would you never give up?
Splitting a bill with {who} usually means…|Exact math, down to the cent~Rounding up and moving on~Taking turns picking up the check~A friendly tug of war over the check|How do you two like to handle shared costs?
A surprise gift card just arrived. What’s first on {whose} wish list?|A big dinner out~New sneakers~A pile of new books~Something for the kitchen|What’s the best gift card you ever got?
Name the impulse buy that’s most tempting for {who}.|Candy at the checkout~A cute mug~A trendy gadget~A random houseplant|What was your last impulse buy?
{Whose} abandoned online shopping cart is full of…|Sneakers in three colors~Kitchen gadgets galore~A stack of books~One very large lamp|What’s something you keep meaning to buy?
Nothing thrills {who} more than…|A coupon stacked on a sale~A free upgrade~A secret clearance find~A price match victory|What’s the best bargain you ever found?
What’s the best use of a surprise windfall in {whose} eyes?|Dinner somewhere nice~Tucking every dollar away~Something small for a friend~A fun new experience|What would you spend a surprise windfall on together?
A pricey item catches {whose} eye. What happens next?|Walks away without looking back~Researches it for three weeks~Adds it to a wish list~Buys it and feels great|What’s the most worth-it purchase you’ve ever made?
How does price shape {whose} restaurant choices?|Always checks the menu first~Picks by mood, not cost~Loves a hidden, cheap gem~Treats dinner as a special event|What’s the best hidden gem restaurant you’ve found?
Choose the saving style that sounds like {who}.|Steady, boring, brilliant~A jar for every goal~Saves in sudden bursts~Spends first, plans later|What would you two save up for?
Open {whose} wallet. What do you find?|Tidy and organized~Stuffed with old receipts~Mostly empty, tap to pay~A museum of loyalty cards|What odd item lives in your bag right now?
Where would you find {who} at a house party?|Hovering near the snack table~Chatting in the kitchen~Dancing in the middle~Befriending the host’s dog|What’s the best party you’ve been to together?
In a group chat, what role fits {who} best?|Meme supplier~Plan organizer~Silent reader~Voice of reason|What’s the funniest group chat you’ve been in?
Introducing {who} to a room full of strangers is…|Instant charm~A warm smile, then a quiet corner~An instant new friend circle~A subtle hunt for the exit|What’s the best way for you two to walk into a crowded room?
Big family dinner: how would you sum up {whose} energy?|Cheerful host~Happily stuffing food~Deep in talk with one relative~Helping in the kitchen, always|What dish defines your family gatherings?
Hosting a get-together with {who} means…|A spotless home and a menu~Pizza and good vibes~A playlist with a theme~Last-minute chaos, perfectly fun|What would your ideal get-together look like?
Think of the tradition that would be hardest to take away from {who}.|The Sunday family meal~An annual holiday movie~Birthday breakfast~A first-snow ritual|What tradition would you two like to start?
When friends ask for advice, {whose} answer tends to be…|Honest and direct~Soft and encouraging~A long story with a point~A funny question back|What’s the best advice a friend ever gave you?
What kind of friend would a stranger guess {who} to be?|The loud, funny one~The calm, loyal one~The adventurous one~The thoughtful organizer|What’s the nicest thing a friend has said about you two?
Pick the phone habit that matches {who}.|Calls for hours~Prefers texting~Sends long voice notes~Lets calls ring, replies later|Who in your life is always worth a long call?
Bumping into a neighbor with {who} usually leads to…|A quick wave, then moving on~A twenty-minute conversation~A friendly nod and a smile~A sudden urge to check the mail|What’s your favorite neighbor story?
The best part of a family reunion for {who} is…|The food table~Catching up with cousins~Flipping through old albums~Late-night card games|What family story gets retold every single time?
If a friend group needed a mascot, which animal would suit {who}?|A loyal golden retriever~A sleepy cat~A clever fox~A bouncy squirrel|What animal would suit the two of you as a pair?
For {whose} birthday, the ideal guest list is…|Just one favorite person~A cozy handful~A packed room~Everyone with a pulse|What would your dream birthday look like this year?
Imagine the end of a party. Which exit fits {who}?|The silent disappearing act~Announcing the departure with hugs~Staying until the lights come on~Leaving early but texting all night|What’s the latest you’ve ever stayed at a party?
What would friends say is {whose} signature move at gatherings?|Telling an epic story~Starting a game~Raiding the snack bowl~Making everyone laugh|Which friend gathering do you always look forward to?
Picture a surprise party for {who}. What’s the reaction?|Happy tears~Loud laughter~Awkward thank-yous~Already suspected everything|What’s the nicest surprise a friend ever pulled off for you?
Turning down which invitation is hardest for {who}?|A spontaneous late dinner~A weekend away~A game night~A concert with friends|Which invitation are you glad you accepted?
Planning a day out with friends, {whose} role is…|Chief planner~Enthusiastic yes-person~Champion of keeping it simple~Last-minute rescuer with ideas|What’s the best day out your friends ever planned?
Which phrase best describes {who}?|Endlessly curious~Warm and cozy~Full of spark~Calm and steady|What phrase would you pick for the two of you together?
{Whose} most harmless quirk is…|Talking to the TV~Rearranging the dishwasher~Humming without noticing~Naming household objects|Which quirk of yours do you secretly love?
After five minutes, what impression would a stranger have of {who}?|Warm and easygoing~Sharp and observant~Funny and a little shy~Confident and curious|What first impression do you think you give?
How would you rate {whose} morning personality?|Bright-eyed and chatty~Silent until coffee~Slow, cozy, and grumbling~Already planning the whole day|What does a perfect slow morning look like?
If {whose} personality were a kitchen appliance, it would be…|A toaster, quick and cheerful~A slow cooker, warm and patient~A blender at full speed~A fancy coffee machine|What would the two of you be as a pair of appliances?
How would the world describe {whose} sense of style?|Casual comfort~Effortlessly put together~Bold and colorful~Whatever was clean|What’s your favorite thing in your closet?
Small disasters, big reactions: what’s {whose} first move?|A shrug and a joke~A deep sigh~Immediate problem-solving~A short, dramatic pause|What small mishap turned into a great story?
Punctuality and {who}: what’s the story?|Early, always~Right on the dot~Fashionably late~Time is a suggestion|What’s the closest you’ve ever cut it?
Choosing a movie with {who} is…|Quick and easy~A forty-five-minute scroll~A negotiation with snacks~A repeat of an old favorite|What movie could you watch a hundred times?
Match {whose} usual mood to a kind of weather.|Sunny with a light breeze~A cozy drizzle~A dramatic thunderstorm~A forecast that changes hourly|What kind of day makes you feel most like yourself?
Drop in unannounced at {whose} place. What do you find?|Spotless, always~Organized chaos~Piles with a system~A creative explosion|What’s your favorite messy-but-happy corner of home?
After midnight, which habit belongs to {who}?|Scrolling in the dark~Snacking in the kitchen~Reorganizing something random~Watching one more episode|What’s your favorite late-night ritual?
When telling a story, what’s {whose} style?|Every tiny detail~Straight to the punchline~Wild hand gestures~Starting, getting sidetracked, circling back|What story do you two tell best together?
Give {who} one perfect compliment. What is it?|A great listener~So funny~Totally reliable~Surprisingly brave|What’s the nicest compliment you’ve ever received?
Lazy Sunday, {whose} version: what’s on the menu?|A blanket and a long show~A slow brunch out~A walk with no goal~Some quiet puttering at home|What does a perfect lazy Sunday look like for you two?
Eavesdrop on {whose} day. Which phrase slips out most?|"Five more minutes"~"Did anyone eat?"~"Hold on, one sec"~"That’s fine, really"|What phrase do you catch yourself repeating?
Somewhere inside {whose} brain is a hidden talent for…|Impressions of cartoon characters~Perfect parallel parking~Remembering every birthday~Winning any staring contest|What’s one random thing you’re strangely good at?
Give {whose} laugh a name. Which fits best?|A wheeze that fills the room~A silent shake with no sound~A big, booming ha~A giggle that spreads|What’s the funniest thing that ever made you both laugh?
When a board game gets tense, what’s {whose} style?|Calm and calculating~Loudly dramatic~Friendly with snacks~Stealthy and quiet|What’s the most intense game night you’ve had?
{Whose} trash talk sounds like…|Playful teasing~An over-the-top announcer voice~Silent but smug looks~Strictly encouraging comments|What’s the funniest thing said during a game?
Pick the trivia category that belongs to {who}.|Movies and TV~Food and cooking~Geography and travel~Music from the nineties|What trivia question stumped you both?
Playing against {who} feels like…|A friendly chat~A championship final~A comedy show~A rematch waiting to happen|Which game deserves a rematch?
Teaming up with {who} on a puzzle is…|Smooth and efficient~Chatty with detours~Quietly focused~Messy but fun|What’s the best puzzle or game you’ve teamed up on?
Cue {whose} victory dance. How would it look?|A subtle fist pump~A full dramatic spin~A long, loud cheer~A quiet, smug smile|What win deserves a proper celebration?
Which game would be a safe bet for {who} to win?|Card games~Word puzzles~Racing games~Trivia battles|What’s your secret game talent?
In a group challenge, what’s {whose} natural role?|Taking charge right away~Cheering from the sidelines~Studying the rules first~Improvising and hoping|What group challenge would you love to try?
If {who} joined a cooking competition, what would the judges say?|"Creative but chaotic"~"Perfectly plated, a bit slow"~"Delicious, a lot of dishes"~"Bold flavors, wild timing"|What dish would you two cook as a team?
The score gets close. What happens to {whose} focus?|Laser sharp~Louder commentary~A sudden snack break~A calm, confident grin|What was your closest finish ever?
Opening a new board game with {who} means…|Studying every page~Skimming the highlights~Learning by playing~Asking someone else to explain|Which game took longest to learn?
Sign {who} up for a friendly challenge. Which one?|A pancake flipping contest~A mini golf tournament~A trivia night~A dance battle|What challenge would you take on together?
In a team draft, where would a captain pick {who}?|First, no debate~Somewhere in the middle~Last, but with a big laugh~Only after a long discussion|What’s your best memory of being picked for a team?
What does a winning streak do to {whose} personality?|Nothing, still humble~A little boastful~Generous with victory snacks~Starts asking for more rounds|What game would you play every night?
Hand {who} a controller. Which game style fits?|Cozy farming and decorating~Fast and competitive racing~Epic quests with a team~Puzzle solving in silence|What’s your favorite game to play together?
A scavenger hunt begins. What’s {whose} secret weapon?|Sharp eyes~Great hunches~A strong sense of direction~Contagious enthusiasm|What prize would you choose for a scavenger hunt?
In a race to finish a puzzle, which tactic is {whose}?|Sorting the edges first~Grouping by color~Trusting gut feelings~Taking a long snack break|What tiny challenge could you two turn into a contest?
As a co-captain, what would {whose} pep talk sound like?|Short and fiery~Long and heartfelt~Packed with jokes~A calm "just have fun"|What pep talk would you give the two of you?
Dangle a prize in front of {who}. What works best?|A shiny trophy~Bragging rights~A free dessert~A day off from chores|What prize would you play for together?
Looking back, what stood out first about {who}?|A great laugh~Careful, thoughtful listening~A sharp sense of style~A nervous but charming joke|What do you remember most from the very first meeting?
Little rituals matter. Which one is most precious to {who}?|A goodnight text~A shared morning routine~A weekly standing date~A silly inside joke|What ritual do you two want to keep forever?
What kind of gift would make {who} smile the widest?|Something handmade~Something silly and unexpected~Something useful for daily life~Something tied to a shared memory|What’s the best gift you’ve ever received?
{Whose} idea of a perfect anniversary is…|A fancy dinner out~A cozy night in~A return to the first-date spot~A surprise day trip|What anniversary memory makes you smile?
Date night, {whose} style: which one is it?|Mini golf and ice cream~Candlelight and a tasting menu~A movie marathon at home~A long walk and street food|What’s your dream date night?
The best surprise breakfast for {who} includes…|Pancakes stacked high~A tiny box of pastries~Eggs made just right~Fresh fruit and a note|What’s your favorite morning treat?
How would you describe {whose} love of cheesy romance?|Secretly obsessed~Rolls eyes but watches~Cries at every ending~Prefers action to feelings|Which movie scene do you both secretly love?
Rewind to a first date. Which detail would stick in {whose} memory?|The restaurant menu~The conversation topics~The awkward moments~The walk home|What detail of your first date stuck with you?
A good morning for {who} starts with…|A warm hug~A cup of something hot~A little extra sleep~Music in the kitchen|What tiny gesture brightens your day?
Sweetest music to {whose} ears: which compliment?|"Great outfit today"~"Hilarious, as always"~"Always so thoughtful"~"Makes everything feel easier"|What’s the nicest thing anyone has said about the two of you?
When planning a date, which job would be handed to {who}?|Picking the place~Booking the table~Choosing the playlist~Planning dessert|What’s the best date you two have planned?
What sweet gesture would make {who} melt?|Taking over a chore~Planning a surprise outing~Remembering a tiny detail~Holding the umbrella in the rain|What’s the sweetest thing someone did for you recently?
Set a candlelit table for {who}. What’s served?|Homemade pasta at home~A picnic under the stars~Takeout in pajamas~A fancy tasting menu|What’s the best meal you two have shared?
First-date jitters? Which setting would put {who} at ease?|A cozy coffee shop~A walk in the park~A lively food market~A casual mini golf course|What first-date setting would you pick today?
Tuck a love note into {whose} drawer. Which style stays forever?|Short and funny~Long and heartfelt~A doodle with a message~A list of favorite memories|What would you write in a note to your partner?
How does {whose} love of tiny traditions show up?|Same restaurant, same table, every year~A yearly trip to the same town~A special mug for special days~Birthday pancakes every year|Which small tradition of yours means the most?
Which song vibe would land on {whose} perfect-evening playlist?|Mellow acoustic~Upbeat pop~Old-school soul~Chill instrumentals|What song belongs to the two of you?
Midweek, an unexpected surprise delights {who}. What is it?|Favorite snack waiting on the counter~A freshly washed car~An unexpected free evening~A playlist made just for the day|What little surprise has made your week?
Anniversary dinner is ending. Which dessert would delight {who}?|Chocolate lava cake~A fruit tart~An ice cream sundae~A shared slice of cheesecake|What dessert tastes like a good memory?`,
  bold: `
In a heated argument, what’s the strongest instinct for {who}?|Prove the point with facts~Leave the room to cool off~Go silent and shut down~Defuse it with a joke|When has stepping away from a fight actually helped the two of you?
Which style of saying sorry is most typical from {who}?|Fast and a little clumsy~A long, carefully worded message~Quietly cooking or fixing something~Only after plenty of private stewing|What made the last apology between you two feel truly finished?
How long does cooling off take after a fight with {who}?|Minutes, then back to normal~A few hours of quiet~One night’s sleep~Days, if a nerve was hit|How do you each know when a fight is really over?
The tell that something still stings after making up with {who} is…|Extra polite tone~Short, clipped answers~Sudden interest in chores~A joke with an edge|What do you wish could be read from your face during a fight?
Nothing gets under the skin of {who} faster than…|Money and spending~Chores and fairness~Time and attention~Feeling misunderstood|Which topic could you handle better if you raised it on a calm day?
When a fight is over, what does making up with {who} look like?|A long hug and a reset~Snacks and a silly show~A calm talk, point by point~Acting like it never happened|What would your ideal first five minutes after a fight look like?
{Whose} argument style is closest to…|Rapid-fire and passionate~Slow, precise and logical~Quiet and deeply hurt~Playful until it gets serious|When did your two styles clash, and when did they balance each other out?
The line that makes any fight worse when said to {who} is…|The words "calm down"~Bringing up an old fight~A sigh and an eye roll~Changing the subject suddenly|What is something you wish could be said mid-fight instead?
If an argument drags on, what softens {who} first?|A sincere apology~A well-timed joke~Hearing the full story~Simply some time alone|What is the quickest thing that has ever softened you during a standoff?
After a fight, {whose} secret wish is…|To be told it’s okay~To hear a real sorry~To be left alone for a while~To laugh about something|What do you want after a fight that you rarely ask for?
What’s the usual first step toward peace from {who}?|A text that breaks the ice~Making tea or food~A direct request for a conversation~Hovering nearby until noticed|What is the smallest gesture that ever made peace feel back in the room?
The part of an argument that lingers longest with {who} is…|A harsh tone~One unfair sentence~Feeling unheard~The silence afterward|What part of a fight do you still carry that your partner might not know about?
For {who}, an apology feels real when it includes…|Naming exactly what went wrong~A change in behavior afterward~Eye contact and a soft voice~No excuses, just the words|What would a perfect apology look like between you two?
Deep down, which part of a disagreement is hardest for {who} to own?|Tone of voice~A forgotten promise~A harsh assumption~Starting it in the first place|What was hard to admit once that got easier with time?
Interrupt {who} mid-argument and the result is…|Volume goes up~Everything goes quiet~Keeps talking right over it~Waits, then restarts calmly|What helps you feel heard when emotions are loud?
Imagine a peace offering from {who}: which is the sneakiest?|A favorite snack appearing quietly~A meme sent out of nowhere~A warm drink delivered in silence~Suddenly doing a dreaded chore|What is the most unexpected peace offering you have ever received?
Under the surface of a small spat, what’s the real issue for {who}?|Feeling respected~Being right~Keeping things peaceful~Having a say|What need sits underneath your most common little argument?
Picture a rough day. What does it look like on {who}?|Short replies and a tight jaw~Nonstop venting~Hiding behind a screen~Cleaning everything in sight|What does the other person do on your rough days that you secretly love?
When work piles up, what’s the first thing to slip for {who}?|Regular sleep~Proper meals~Basic patience~Answering messages on time|Which part of your routine do you guard when life gets heavy?
Pick one: what would turn around a bad day for {who}?|A warm shower and silence~A long, tight hug~Comfort food~Laughing at something dumb|What comfort ritual would you like the two of you to build?
Stress shows up for {who} most often as…|Tight shoulders and headaches~Restless pacing~Heavy tiredness~A stomach in knots|Where does stress live in your body, and what eases it?
What’s the worst thing to say to {who} on a terrible day?|"It could be worse"~"Everything happens for a reason"~Unrequested step-by-step advice~"Just try to relax"|Which words on a hard day stuck with you long afterward?
How should advice be offered to {who} when stressed?|Wait until asked~Ask first if advice is wanted~Keep it short and practical~Skip it and just listen|How would you like to be asked what you need when pressure is high?
Which stress habit would a stranger never guess about {who}?|Baking or cooking for hours~Scrolling until dawn~Organizing drawers at midnight~Pacing while talking to the wall|Which stress habit did you pick up from someone else?
If an hour opened up, what would be the dream plan for {who}?|A nap with no alarm~A long walk alone~Mindless television~A call with a close friend|What would your dream free hour include if nothing were off limits?
A stress snap from {who} usually sounds like…|A sharp, sudden comment~A heavy sigh~Complete silence~A joke that lands badly|When you snap under pressure, what do you wish the other person would do?
Without a word, how can anyone spot the stress level of {who}?|Shoulders creeping upward~Unusually tidy surroundings~Skipped meals~Eyes glued to a screen|What early sign of stress could you two agree to watch for?
How much space is right for {who} when overwhelmed?|None, company helps~A little, within earshot~A closed door and an hour~A full evening, no check-ins|What signal for needing space could you both use without it stinging?
After a hard week, the ideal Friday night for {who} is…|A couch and no plans~A quiet dinner out~Friends and noise~Early bed, phone off|What makes a great ending to a hard week for the two of you?
Pick one: which little gesture would melt {who} on a bad day?|A note left somewhere~Dinner already handled~A silly voice message~Tea made without asking|Which small act on a bad day has stayed in your memory?
Of all the daily stress triggers, which hits {who} hardest?|Running late~A messy home~Money worries~Too many people at once|Which stress trigger would you most like to tackle together?
When help is offered to {who}, what’s the usual barrier?|Plain old pride~Fear of being a burden~Not knowing what’s needed~Worry about looking weak|When has accepting help turned out better than you expected?
Pick one: which mood fits {who} when overloaded?|Snappy and short-fused~Teary and tired~Flat and far away~Oddly cheerful and busy|What do you need most when your mood tips over the edge?
What would make {who} feel properly looked after tonight?|Taking over the evening tasks~Sitting close, saying little~A home-cooked meal~Hearing that effort is noticed|What one change would make your evenings feel more like care?
Imagine learning a secret about {who}: which would be funniest?|A guilty-pleasure playlist~A hidden snack stash~A cringey teenage hobby~A harmless fib told for years|What harmless secret would you happily confess tonight?
When facing an awkward question from {who}, what’s the usual answer?|Blunt truth, no padding~Truth, gently packaged~A joke, then truth later~A pause and a topic change|When has an honest answer been harder to give than it was worth?
Which white lie is easiest to expect from {who}?|Claiming to be almost ready~Saying dinner was great~Calling a gift perfect~Insisting nothing is wrong|Which tiny white lie would you like to retire for good?
What’s the best way to earn deep trust from {who}?|Consistency over time~Telling hard truths~Keeping small promises~Showing up unprompted|What first made you feel you could trust someone completely?
If a hard truth had to be shared with {who}, how would it land best?|Straight, in one sentence~On a walk, side by side~In writing, to digest alone~Warmth first, truth second|What is the kindest way you have ever heard a hard truth?
Which kind of secret is hardest to keep from {who}?|A surprise gift~Exciting good news~Embarrassing news~A worry still unresolved|What would you like to share without worrying about how it lands?
Trust with {who} breaks fastest through…|Small lies that pile up~Promises quietly dropped~Hearing news secondhand~Evasive answers about money|Which moment between you two built the most trust?
Confess something to {who} and the response is…|Calmly, with questions~Visibly hurt, then understanding~With a joke to ease it~Needing a day to think|What response would you hope for if you confessed something?
Pick one: which phrase best captures the honesty of {who}?|Brutally open~Honest when it matters~Selective by habit~Honest, but after a delay|Where do you draw the line between privacy and secrecy?
{Whose} attitude toward phone privacy is…|Open book, nothing hidden~Private, but nothing to hide~Locked, purely out of habit~Surprisingly strict|What does privacy mean to you inside a relationship?
The best proof of loyalty to {who} is…|Honest feedback in private~Speaking up when criticized~Remembering tiny details~Staying put through hard times|Which loyal moment do you remember best, and why?
How easily is a past mistake forgiven by {who}?|Quickly, then dropped~Slowly, but completely~Forgiven, never forgotten~Only after real change|What helps you let go of an old mistake, yours or someone else’s?
Hypothetically, which hidden habit would be most awkward to have discovered about {who}?|Binge-watching in secret~Eating from the container~Talking to pets in a baby voice~Singing loudly when alone|Which guilty habit are you oddly proud of?
Honestly, what’s hardest for {who} to admit out loud?|Needing more attention~Being scared of failing~Being wrong, again~Feeling lonely sometimes|What have you been meaning to say out loud for a while?
When someone asks {who} a direct question, what shows up first?|A truthful answer, fast~A careful pause~A question back~A defensive joke|Which question would you like to be asked more often?
Late at night, what’s the quickest way to get {who} to open up?|Going first with a confession~A quiet drive~Darkness and a still house~Plain curiosity, no pressure|Which setting makes it easiest for you to be honest?
The hardest promise for {who} to keep would be…|Never being late~Staying off the phone~Not keeping score~Always sharing feelings|Which promise between you two matters more than it sounds?
What sparks a flicker of jealousy in {who}?|Easy laughter with someone else~A glowing mention of an ex~Attention going elsewhere~Someone else’s big success|When did a small pang turn out to be about something bigger?
Jealousy on {who} looks like…|Quiet and distant~Teasing with a sting~Sudden extra affection~Questions disguised as small talk|How would you like jealousy to be handled when it shows up?
For {who}, the reassurance that lands best is…|Words said plainly~A long hug~Small actions repeated~An hour of undivided attention|Which reassurance do you wish you had heard much earlier in life?
The insecurity best hidden by {who} is…|Not feeling interesting enough~Body image worries~Career doubts~Fear of being too much|Where do you think that kind of insecurity first took root?
What makes {who} feel secure in the relationship?|Predictable routines~Public affection~Open plans for the future~Steady daily check-ins|Which shared routine makes you feel most settled together?
Pick one: which sentence would calm {who} down fastest?|Still the first choice~Nothing has changed~Nobody else comes close~Picked again, every day|Which sentence would you like to hear more often?
Where does comparison hit hardest for {who}?|Appearance and style~Career progress~Social life and friends~Money and lifestyle|How do you want to handle comparison when it creeps in?
When feeling left out, what’s the unspoken reaction from {who}?|Goes extra quiet~Acts like nothing hurts~Picks a tiny fight~Seeks reassurance sideways|What would you want from the other person if you started pulling back?
What’s the tiniest thing that makes {who} feel overlooked?|Unanswered messages~A forgotten detail~A phone out at dinner~Plans made without asking|Which small oversight has stayed with you longer than it should?
Imagine feeling most chosen: which moment would do it for {who}?|Being introduced proudly~A message out of nowhere~Plans built around quality time~Hearing it said in front of others|When have you felt most chosen by anyone?
If a compliment goes to someone else, which reaction fits {who}?|Genuine cheer~A hidden pang~Playful teasing~Quiet self-doubt|What changes inside when someone else gets praised and it stings?
{Whose} secret need for reassurance is…|Daily, in small doses~Rare, but it matters~Only after a rough patch~Constant, but rarely requested|How could reassurance be requested in a way that is easy to give?
At a party full of strangers, what’s the quiet worry for {who}?|Seeming boring~Being left alone~Saying something awkward~Being compared to others|What is something you worried about that never happened?
What would help {who} stop replaying a worry?|Saying it out loud~A distraction~Being reminded of the facts~Sleeping on it|Which thought loops most for you, and who could help break it?
{Whose} biggest fear in love is…|Growing apart slowly~Being replaced~Becoming a burden~Never being understood|Which fear would you like the two of you to talk about more?
Compliments land best with {who} when they are…|About character~About appearance~About talent or work~Anything said unprompted|Which compliment have you never quite believed, and why?
What’s the sneakiest way insecurity leaks out of {who}?|Fishing for compliments~Apologizing too much~Checking the phone repeatedly~Joking about own flaws|How does insecurity usually sneak into your own days?
What’s the most natural way to hear "I love you" from {who}?|Out loud, unprompted~In writing~Through actions all day~Whispered at bedtime|How do you most like love to be expressed, and how often?
Which sentence is hardest for {who} to say sincerely?|A direct declaration of love~A plain apology~A request for help~A confession of being scared|What would make a hard sentence easier to say?
When feelings run high, what’s the first outlet for {who}?|Talking, and plenty of it~A walk alone~Music in headphones~Touch and closeness|What do you most need around you when emotions run high?
The sign that something has truly moved {who} is…|Eyes welling up quietly~A flushed face~A huge, goofy grin~Jokes to hide it|When did you last feel truly moved, and by what?
How does asking for comfort feel for {who}?|Easy and natural~Awkward but doable~Almost impossible~Only possible after a hint|What would make asking for comfort feel easier?
Of these, which is the most vulnerable thing for {who} to share?|A childhood memory~A deep fear~A dream that feels too big~A past embarrassment|What would you like someone to know about you, deeply?
Tears come easier around {who} when there is…|No one watching~A gentle silence~Someone else crying first~A dark room or car ride|What makes it safe for you to let emotions show?
Which way of showing love comes most naturally to {who}?|Cooking or fixing things~Messages out of the blue~Planning surprises~Long, undivided listening|How do you most like to show care, and how do you like it returned?
To {who}, being needed feels…|Warm, like belonging~A little heavy~Both scary and wanted~Surprisingly rare|When did you last feel truly needed, and how did it feel?
What stands in {whose} way when asking for closeness?|Plain old pride~Fear of rejection~Not knowing the words~Thinking it isn’t necessary|What do you think holds words back in moments of need?
Pick one: which emotion gets hidden best by {who}?|Sadness behind a smile~Anger behind politeness~Fear behind jokes~Joy behind a poker face|Why do you think that feeling gets the most practice at hiding?
Think of something to tell {who} more often: which is it?|A detailed compliment~A simple, sincere thanks~Being missed, out loud~Pride in progress made|What would you love to be told more often?
How quickly does a big feeling reach words from {who}?|Right away~By the end of the day~After days of thinking~Only if asked directly|What helps you find words when feelings are big?
A moment that makes {who} feel closest to a partner is…|Laughing until it hurts~Sitting in comfortable silence~Sharing a secret~Getting through something hard|Which shared moment made you feel closest to each other?
Which feeling takes the most courage for {who} to name?|Feeling hurt~Feeling needy~Feeling deep love~Feeling unsure|Which feeling do you wish you could name sooner?
How would a surprise heartfelt letter land with {who}?|Tears, then a hug~An embarrassed smile~Rereading it many times~A joke, then quiet joy|What kind of unexpected tenderness would you want more of?
{Whose} most patience-testing little habit is…|Leaving cups around the house~Running a bit late~Eyes glued to a phone~Interrupting stories midway|Which small habit have you come to find oddly charming?
What does the relationship need more of from {who}?|Time together~Honest conversation~More spontaneity~Appreciation said out loud|What does this season of your relationship need most?
Behind the smile, which small resentment is most likely carried by {who}?|Unequal chores~Plans always decided by one person~Unanswered messages~Uncredited effort|What small thing could be fixed before it grows into a big one?
If a weekly check-in were suggested to {who}, what’s the likely reaction?|Relieved and ready~Curious but awkward~Eye-rolling, then willing~Nervous it means trouble|What would make a regular check-in feel natural instead of heavy?
What goes unnoticed most often about {who}?|Quiet effort behind the scenes~Small sacrifices~Shifts in mood~A need for downtime|Which of your efforts would you like noticed a little more?
In the chore wars, which battle matters most to {who}?|Dishes piling up~Laundry mountains~Planning every plan~Remembering all the little tasks|What would a fair split of the chores look like for you two?
Pick one: which unspoken rule best applies to {who} in love?|Never go to bed angry~Always give space first~Keep the small stuff small~Say it now or let it go|Which unspoken rule would you like to say out loud?
Looking at the week, which routine could use a tweak for {who}?|Rushed mornings~Scattered evenings~Repetitive meals~Overbooked weekends|Which small tweak would change the mood of your whole week?
Right now, which kind of attention would mean the most to {who}?|A full evening, phones away~A thoughtful question~A hand held in public~Help with a nagging task|What does quality attention look like to you these days?
A resentment usually slips out of {who} as…|Dry, pointed sarcasm~A sudden big talk~Passive silence~A list kept for months|How could small annoyances get said earlier and more gently?
When something bothers {who}, how long before it gets mentioned?|Right away~Within a day~After a week of simmering~Only during a bigger fight|What helps you speak up before something starts to simmer?
This month, what would help {who} feel more connected?|More laughter~More quiet time together~More adventure~More deep conversation|What would help you feel closer to each other this month?
Compromise time: which one is hardest for {who}?|Where to spend holidays~How to spend money~How tidy the house stays~How much time with friends|When has a compromise turned out better than either first choice?
{Whose} quiet request in a relationship is…|Notice the effort~Say thanks more often~Plan something fun~Slow down a bit|What would you like to be noticed more often?
A relationship wish list for {who} would include…|A shared hobby~Fewer screens at night~Clearer plans for the future~More unplanned adventures|What is one thing you would both add to life together?
If there were a user guide for {who}, what would the first line say?|Feed well before talking~Give space, then closeness~Say the thing directly~Humor first, then truth|What belongs in your own user guide that nobody has been told yet?
Which picture of the future fits {who} best?|A quiet house and a slow routine~A busy city and a packed calendar~Always somewhere new, bags half packed~A full, loud table most nights|Which of those futures would you really want to live in together?
Where big plans are concerned, {whose} style is…|Spreadsheet first, then action~Leap now, sort it out later~Talk about it forever, rarely start~Quietly work on it until it’s done|Tell the story of a plan that changed shape once you started.
What would tempt {who} to walk away from a great job?|More freedom over time~A boss worth following elsewhere~A calling that finally got loud~A move for love or family|What would you happily trade some pay for?
The ambition that sounds most like {who} is…|Build something that carries a name~Be the best at one craft~Earn enough to stop worrying~Live well and keep work small|Which ambition have you outgrown, and which has held on longer than expected?
On an ordinary Tuesday five years from now, what would suit {who} best?|Early start, focused work, home by six~Slow morning, projects, long walk~Chaotic, creative, no two hours alike~Busy with family and errands, happily|What does your ideal ordinary day have that most people’s skip?
How would you describe {whose} relationship with risk?|Calculated, with a backup plan~Bold, with luck on the side~Cautious until the last second~Thrilled by it, honestly|Which risk are you most glad got taken, by either of you?
When planning a year ahead with {who}, what’s the tricky part?|Agreeing on what comes first~Keeping the plan from getting too tight~Making room for surprises~Staying excited past the first month|Tell the story of a plan you two made that actually happened.
A milestone that would mean the world to {who} is…|A home with its own front door~A career goal finally hit~A big trip, long overdue~Seeing a loved one settled happily|What would it take for you to feel you had reached that milestone?
Imagine retirement: which daydream suits {who}?|A boat, a beach, and no alarm~A garden and a big kitchen~A project that never really ends~Road trips with no fixed return|What part of growing older are you quietly looking forward to?
What would make {who} feel a life was well spent?|Work that left a mark~Time that was mostly unhurried~People who showed up at the end~Stories worth telling at dinner|What would you want to be remembered for?
If luck handed {who} a free year, how would it be spent?|Learn a craft from the ground up~Travel until the money runs low~Rest properly, finally~Start the thing always put off|What would you want to be different by the end of that year?
When money gets tight, what’s the first instinct of {who}?|A tighter budget and a clear plan~Side hustle and extra hours~Calling in help from family~Trying not to think about it|What got you through the last time money felt tight?
{Whose} dream job would mostly involve…|Making things with both hands~Leading a team toward something big~Total freedom and no meetings~Helping people in a direct way|Which part of that job would you keep even if it paid nothing?
Settling down, in {whose} mind, sounds…|Exciting and overdue~Fine, someday~Like losing momentum~Different every week|What does settling down actually mean to you, in real life?
An unfinished goal that matters to {who} is…|Writing or making something lasting~Owning a real home~Seeing places still on the list~Mastering one craft|What’s the goal you keep rescheduling, and what keeps happening?
Deep down, the biggest worry for {who} about the future is…|Money running short~Not being good enough~Time slipping away~Disappointing someone loved|Which worry shrinks when it’s said out loud together?
On {whose} vision board, the phrase would be…|Go further~Stay close~Build slowly~Say yes more|What phrase would you put on a vision board you two shared?
What kind of weekend would recharge {who} most?|Alone with a book and silence~Out with friends until late~Home together, doing nothing much~A day trip with a loose plan|When did you last need space, and how did you ask for it?
How much time apart feels right to {who}?|A few hours here and there~One full evening a week~A weekend now and then~Hardly any, honestly|What makes time apart feel like a gift instead of a distance?
What does space look like for {who}?|A closed door and headphones~A long walk, no destination~A night out with friends~A project that swallows the hours|What’s the kindest way you two could give each other space?
Friendships for {who} tend to be…|A couple of very close ones~A big, wide circle~Mostly far away and online~Mostly shared as a couple|How do your friendships differ, and what do you like about your partner’s?
Where does {whose} need for independence show up most?|Money and personal choices~Time with friends~Hobbies and alone time~Big decisions about the future|Where would you like more room, and where more togetherness?
{Whose} idea of togetherness is closest to…|Same room, separate things~Shared plans for everything~Doing life side by side~Staying in touch all day|What’s your favorite kind of ordinary time together?
If the choice were forced, which trip would suit {who}?|A solo trip, no itinerary~A shared trip, every day planned~A group trip with friends~A visit home to family|Where would you love to go next, together or apart?
What’s the first sign of a quiet mood in {who}?|Shorter answers than usual~Sudden interest in tidying~Headphones appearing~A very polite smile|Which signal do you wish your partner could read more easily?
With {who}, the best kind of closeness is…|Easy silence, no pressure~Long talks that run late~Private jokes nobody else gets~Working on something side by side|Describe a recent moment that felt exactly like that.
Of these, which is guarded most closely by {who}?|Free evenings~A favorite hobby~Unfinished ideas~A bad mood|What do you guard that your partner might love to be invited into?
Around decisions, {whose} habits are best described as…|Decides alone, informs after~Asks opinions, then decides~Wants a real partner in every call~Avoids deciding at all|Which decision would you most like to make together from now on?
{Whose} social battery is usually…|Full after a big crowd~Gone after a few hours~Best in small, planned doses~Dependent on the company|How do you two decide when to go out and when to stay in?
In a relationship, what’s most worth protecting, to {who}?|Own time and hobbies~Friendships outside the couple~Money and financial choices~Private thoughts and feelings|What do you protect that the other may never have noticed?
For {who}, being a couple means…|Two whole people, side by side~A team with one plan~Best friends with separate lives~One home base, many adventures|How would you each rewrite that phrase in your own words?
Right after a disagreement, what helps {who} feel close again?|A little time alone first~A warm word right away~Doing something ordinary together~A clear sorry and a plan|What’s your quickest route back to each other?
During a long stretch apart, what would be hardest for {who}?|Daily check-ins going quiet~Sleeping in a different place~Missing the little jokes~Handling everything alone|How would you want to stay close during a long stretch apart?
The perfect shared evening for {who} looks most like…|Takeout, a show, no phones~A big dinner with friends~Each in a corner, happily busy~A night out until midnight|What was the best evening you had lately without any plan?
When facing a big choice, what matters most to {who}?|How it feels in the gut~What the numbers say~What loved ones would think~Whether it sounds like an adventure|Tell the story of a gut-feeling choice you never regretted.
Which value is non-negotiable for {who}?|Honesty, even when awkward~Loyalty to people loved~Freedom to choose~Kindness, whatever it costs|When was that value last tested in your life?
If extra money showed up, which splurge would make sense to {who}?|Great food and good company~Travel and experiences~Gear for a favorite hobby~Comfort at home|What’s the best money you’ve ever spent?
What does success mean in {whose} book?|Time to do what’s loved~Money in the bank~A strong circle of people~Work that truly mattered|How has your own idea of success shifted over the years?
What’s the best quality in {who}, honestly?|Steady, can be counted on~Fiercely curious~Generous without keeping score~Brave when it counts|Which quality have you only recently started to appreciate in your partner?
Which small thing matters more than it seems to {who}?|Being on time~Remembering what was said~Keeping promises, big and small~A sincere, heartfelt thanks|What small thing matters a lot to you that you rarely mention?
Which cause is closest to {whose} heart?|Education and learning~Animals and nature~Health and care~Fairness and justice|How does that cause show up in your everyday life?
At the center of {whose} life sits…|Freedom to roam~Security at home~A bit of adventure~Belonging somewhere|Which of those four is quietly pulling at you right now?
At a crossroads, what advice carries the most weight for {who}?|A longtime friend’s blunt opinion~A written pros-and-cons list~Sleeping on it~A quiet inner nudge|Who gives you the advice you actually listen to?
What counts as a good day to {who}?|Got a lot done~Laughed until it hurt~Time outdoors in quiet~A loved one nearby|What made your last really good day so good?
Where does {whose} generosity show up the most?|In time given to others~In money, quietly~In patient listening~In practical favors|Tell the story of a generous act that stuck with you.
Hardest to give up, for {who}, would be…|Comfort and routine~Spontaneity and surprise~Personal ambitions~A close circle of friends|What would you gladly give up for more time together?
How important is honesty to {who}, even when it stings?|Essential, even when brutal~Essential, but delivered kindly~Flexible if it keeps the peace~Depends on who’s asking|Tell the story of a hard truth that ended up helping you.
Which quality in others earns the most admiration from {who}?|Quiet humility~Everyday courage~Sharp humor~Calm under pressure|Who in your life shows that quality, and how?
On work and rest, {whose} stance is…|Work hard, rest harder~Rest is for the finished~Balance, guarded fiercely~Blur the line and enjoy it|What would a balanced week look like for you two?
Which trait would make {who} trust someone quickly?|Doing what was said~Being open about flaws~Treating waiters well~Being a good listener|How did someone earn your trust fastest?
{Whose} conscience is quickest to speak up about…|Money and fairness~Time wasted~Friends neglected~Promises forgotten|What does your conscience nag about that nobody else notices?
Looking back over recent years, which change in {who} stands out?|More relaxed about small stuff~Braver about big things~Clearer about what’s wanted~Softer and more open|What change in yourself are you proudest of?
Behind {whose} confidence, the hard-won lesson is…|Not everything can be controlled~Asking for help isn’t weakness~Rest is part of the work~Some fights aren’t worth it|What lesson cost you the most, and what did it give back?
How would you describe {whose} younger self?|Fearless and a little reckless~Shy and watchful~Loud, funny, always performing~Serious beyond the years|What would you say to that younger version, if you could?
Right now, {whose} life feels most like a phase of…|Building something new~Rebuilding after a hard stretch~Coasting, in a good way~Searching for what’s next|What would make this phase feel even better?
Standing in the way of change for {who} is most often…|Habit and comfort~Fear of failing~Not knowing where to start~Other people’s expectations|What’s one small first step toward a change you’ve been putting off?
When {whose} mind changes, how does it happen?|Slowly, after plenty of thought~Suddenly, after one moment~Only with a very good argument~Rarely, but completely|What’s something you changed your mind about recently?
Which compliment about growth would mean the most to {who}?|Calmer than before~More confident than ever~Kinder than expected~Braver than anyone guessed|What growth in your partner do you wish they could see?
In a new situation, what’s {whose} first move?|Watch quietly and learn the room~Jump in and sort it out later~Ask a lot of questions~Find one familiar face|What new thing have you two tried that surprised you?
Which old habit is hardest to shake for {who}?|Overthinking small things~Taking on too much~Avoiding hard talks~Being hard on the self|Which habit are you most ready to let go of, and why?
How does {whose} confidence usually grow?|From small wins, slowly~From being trusted with big things~From encouragement by someone close~From proving the doubters wrong|Who helped your confidence grow when it mattered?
Looking back, {whose} proudest moment was probably…|Finishing something hard~Standing up for something~Starting over bravely~Helping someone else rise|Tell the story behind your proudest moment.
How has {whose} way of handling stress changed?|Calmer, with better tools~Louder, honestly~Quieter, keeping things in~Pretty much the same|What helps you cope now that didn’t work years ago?
A change in the relationship that would delight {who} is…|Handling conflict better~More playfulness~Deeper honesty~More shared adventures|Where has the relationship grown the most so far?
If a younger self met {who} today, the first reaction would be…|Surprise at how calm things are~Pride, mixed with disbelief~Relief that it worked out~A thousand questions|What would a younger you be most surprised by today?
Season by season, {whose} energy right now feels like…|Spring: planting new things~Summer: full speed ahead~Autumn: letting go of extras~Winter: resting and recharging|What would you like the next season to bring you two?
In a crisis, what’s the strongest side of {who}?|Steady and practical~Quietly supportive~Surprisingly funny~Fierce about protecting loved ones|When did your partner surprise you in a crisis?
A change that feels overdue to {who} is…|A healthier routine~A new line of work~Firmer boundaries~More fun, less worry|What would the first month of that change look like?
{Whose} childhood home was mostly…|Loud, warm, and chaotic~Quiet and orderly~Busy with everyone else’s needs~Close, but short on words|What’s one tradition from childhood you’d happily pass on?
Today, {whose} bond with family is closest to…|Close and a little overlapping~Warm, from a respectful distance~Complicated but loyal~Peaceful, rarely deep|What do you wish your families understood better about you two?
By example, {whose} family taught best…|Hard work and responsibility~Telling stories and laughing~Keeping feelings private~Looking after one another|What did you learn at home that you’d rather unlearn?
A family habit that has rubbed off on {who} is…|Worrying about everyone else~Saving for a rainy day~Talking over each other~Keeping things quiet and calm|Which family habit would you gladly keep?
In {whose} family, feelings were mostly…|Shared loudly and often~Kept politely out of sight~Expressed through food and favors~Worked out slowly, later|How do you two handle feelings differently from that home?
For {who}, the family pattern most worth leaving behind is…|Silence after conflict~Constant worry about money~Pressure to meet expectations~Letting small things build up|Which pattern are you already doing differently together?
When a past relationship comes up, which reaction fits {who}?|Open and easygoing about it~Quiet, changing the subject~Curious about the lessons~Still a little guarded|What did a past relationship teach you that still helps?
Out of past relationships, the lesson that shaped {who} most is…|Say things sooner~Protect personal space~Trust takes time~Pick kindness over chemistry|What do you do differently now because of the past?
An old worry that still visits {who} now and then is…|Being too much for someone~Not being enough~Being left behind~Repeating old mistakes|What helps when that worry shows up?
Talking about the past feels safest to {who} with…|Patient listening, no fixing~A gentle sense of humor~A walk instead of a sit-down~A clear chance to stop anytime|What helps you open up about harder things?
When something’s bothering {who}, what usually follows?|A quick vent, then moving on~Quiet thinking, alone~Waiting for someone to ask~Few words, until much later|What’s something that’s easier to say with a gentle nudge?
From family, the gift that shows up most in {who} is…|A sense of humor~A work ethic~A big heart~A stubborn streak|Which gifts from your own families did you each get?
Dearest to {who} is probably the childhood memory of…|A holiday with everyone present~An ordinary afternoon with a grandparent~A road trip in the back seat~A quiet moment, safe at home|Describe a memory that still makes you smile.
At {whose} family table, love was usually shown by…|Food piled on every plate~Loud, open affection~Practical help, no speeches~Jokes and teasing|What did love look like at home when you were small?
Under family pressure, what’s the instinct of {who}?|Smooth things over~Hold firm~Step back and breathe~Crack a joke|What helps you two stay united around family?
A part of {whose} past that deserves more credit is…|A hard year that built strength~A friend who showed up~A move that changed everything~A mistake that taught a lot|What part of your past deserves a little more credit?
Feeling loved, for {who}, mostly comes from…|Kind words said out loud~A thoughtful, practical favor~Full attention, phone away~A small surprise out of nowhere|When did you last feel that, and what set it off?
The best way to say thank you to {who} is…|A handwritten note~Help with a chore~A planned evening~Warm praise in front of others|What’s the nicest thank you you’ve ever received?
{Whose} everyday way of showing love is…|Doing small useful things~Saying it often~Making time, no matter what~Remembering tiny details|Which small act of love might have gone unnoticed lately?
How do small gestures usually land with {who}?|Instantly noticed and treasured~Appreciated, but in private~Easy to miss in a busy week~A bit awkward, secretly loved|What small gesture would brighten your day tomorrow?
Being appreciated means most to {who} when…|Advice is asked for~Effort is noticed out loud~Trust comes without checking~Thanks arrive without prompting|How could you two notice each other’s effort more often?
The love note that would suit {who} best is…|A long letter, heartfelt and honest~A short text at the right moment~A joke only the two share~A song with a message attached|What’s the best message you’ve ever received?
In {whose} case, affection usually shows up…|Quietly, in daily habits~Loudly, with jokes~Through generous gestures~Through plans made ahead|What’s an example of affection you never forgot?
On a hard day, the most loving thing for {who} would be…|Dinner made without asking~Sitting nearby, saying little~A long listening ear~Someone handling the to-do list|What would make a hard day lighter right now?
To make {who} light up, the surprise would be…|A plan arranged without warning~A note found later~Breakfast ready one morning~A long-awaited visit|What’s the best surprise you’ve ever been given?
When {whose} voice goes quiet, it usually means…|A need to think~A feeling of being unseen~Plain tiredness~Quiet contentment|How can you tell the difference without asking?
Words that would warm {who} up most are…|Thanks for noticing~That was brave~No rush at all~Great work today|What do you need to hear more often than you get?
Every day, the ritual that would mean most to {who} is…|A proper goodnight talk~A morning message~A shared coffee or tea~A walk after dinner|Which ritual do you two already have, and which would you add?
During a big project, real support for {who} looks like…|Taking over small chores~Being the loudest cheerleader~Asking good questions~Giving space and leaving food|What support helped most the last time you were swamped?
For {who}, a compliment usually…|Brightens the whole day~Gets deflected with a joke~Gets quietly stored away~Makes things a bit awkward|What compliment have you carried around the longest?
The kind of attention that feels best to {who} is…|Undivided, phones away~A thoughtful question~Being included in plans~Little check-ins all day|When did you last feel properly seen by your partner?
In the eyes of {who}, love is proven by…|Showing up when inconvenient~Remembering a detail from long ago~Staying through hard times~Effort made every single day|When did you feel most certain of being loved?`,
  afterdark: `
To flirt with {who}, the best opening move is…|Holding eye contact a beat too long~Teasing about something small~Paying one specific compliment~Staying playful and a little mysterious|What’s the best flirt anyone has ever landed on you?
Which opening line would work best on {who}?|A bold, confident hello~A clever, offbeat question~A sincere, specific compliment~A teasing little challenge|What do you remember about the first words you two exchanged?
Across a crowded room, which signal would make {who} look twice?|A slow smile~A raised eyebrow~A tiny, secret wave~Steady, unbothered eye contact|What’s the best look anyone has ever sent you across a room?
A first spark for {who} would most likely come from…|A shared joke~A long conversation~A glance that lingered~Pure, unexplainable timing|Tell your version: when did it first feel like something?
A teasing nickname for {who} would most likely be…|Something sweet and soft~Something sarcastic but fond~An inside-joke name~Something dramatic and over the top|Which pet name would you secretly love to hear?
When teasing {who}, which approach lands best?|Dry, deadpan jabs~Dramatic mock outrage~Gentle ribbing with a wink~Quoting an old line back|What’s a tease you secretly love getting?
Imagine a phone buzzing: which message would make {who} smile?|A late-night, out-of-nowhere check-in~A random compliment, no context~A flirty one-word reply~A throwback to a shared joke|Which message have you reread more than once?
On a first date, what would impress {who} most?|Genuine curiosity~A well-timed joke~Calm confidence~A flash of unexpected daring|What made a first date feel like it was going well?
Where would a flirtation most likely begin for {who}?|In a coffee line~Across a dinner table~At the edge of a party~Through a long text thread|Where did the two of you first really talk?
Which smile best matches {whose} flirty side?|Slow and knowing~Wide and unfiltered~Crooked and a little shy~Barely there, but meaningful|Whose smile has ever given you butterflies?
The surest sign of {whose} interest in someone is…|Remembering tiny details~Leaning in closer~Texting back suspiciously fast~Finding excuses to stay around|Which tiny sign gave away your interest before a word was said?
What would catch {who} off guard in the best way?|A sudden, sincere compliment~An unexpected invitation~A playful dare~A direct confession of interest|When did someone last surprise you in a good way?
Which playful challenge is hardest to turn down for {who}?|A staring contest~A trivia duel~A dance-off in the kitchen~Two truths and a lie|What should the winner get?
When a first flirt goes unnoticed, what’s {whose} second attempt like?|Subtler, with extra smiling~Louder and more obvious~A joke to cover the nerves~Waiting for a better moment|Has a missed signal ever turned into a great story?
Natural flirty remarks from {who} sound like…|Careful, this could become a habit~That smile is trouble~Stay a little longer~Impressive. Keep going.|What flirty line has actually worked on you?
Attractive confidence in {who} looks like…|Quiet, unhurried calm~Bold, room-filling energy~Easy self-mockery~Total focus on the person present|Who is the most confident person you know, and what gives it away?
{Whose} late-night voice is best described as…|Low and unhurried~Warm with a little rasp~Soft, almost a whisper~Playful, with a laugh underneath|Whose voice could you happily listen to for hours?
Anyone meeting {who} first notices…|The eyes~The smile~The energy in the room~The way of dressing|What did you each first notice about your partner?
On {who}, the most irresistible outfit is…|Dressed up for a night out~Effortless jeans and a tee~A cozy, oversized sweater~A sharp, tailored jacket|Which outfit of your partner’s is still stuck in your memory?
Humor is most attractive in {who} when it’s…|Quick and dry~Goofy and silly~Sharp and sarcastic~Warm and story-driven|What’s the funniest moment the two of you have shared?
How does {whose} eye contact usually feel?|Calm and steady~Intense, almost a challenge~Warm, with a quick glance away~Playful, with a raised brow|When was eye contact last the best part of a moment?
Without trying, what habit makes {who} more attractive?|Listening with full attention~Laughing easily~Holding a door, a hand, a space~Moving through a room with ease|What do you find attractive that most people overlook?
Which skill looks most attractive on {who}?|Cooking with confidence~Fixing something properly~Playing an instrument~Telling a story brilliantly|What skill have you watched and thought, wow?
The detail someone would remember most about {who} is…|A signature scent~A particular laugh~A certain way of walking in~Hands that are always moving|Which tiny detail about the other is oddly unforgettable?
Where does {whose} most attractive side show up?|Dressed up at dinner~Laughing with friends~Deep in focus at work~Just woken up and relaxed|When did you last see the other fully in their element?
The most attractive kind of ambition in {who} is…|Building something from scratch~Mastering a craft quietly~Chasing big, bold plans~Caring deeply about people|What drive in a person do you find most compelling?
How would you describe {whose} entrance into a room?|Unhurried and sure~Quick and purposeful~Casual, with a slight sway~Stopping to greet everybody|What’s the best entrance you’ve ever witnessed?
{Whose} style could best be called…|Polished and put together~Casual and effortless~Bold and a bit unexpected~Classic with one great detail|Which piece would you love to see your partner wear again?
Nobody could look away from {who} when there’s…|A quick, unexpected laugh~A calm, certain presence~A flash of mischief~Real warmth toward people|When did you realize you could not look away?
Coming from {who}, the most attractive small act of attention is…|Remembering a passing comment~Noticing a new haircut~Asking a real follow-up question~Quietly solving a small problem|When did someone’s attention last make you feel really seen?
For a date, what setting would be ideal for {who}?|A candlelit corner table~A rooftop at sunset~A long walk with no plan~A blanket and a movie at home|What would your perfect evening look like, start to finish?
Music that sets the mood for {who} is…|Slow jazz and low light~An old-school love song playlist~Acoustic and mellow~A deep, steady beat|Which song belongs on the soundtrack of you two?
The date plan that seems most romantic to {who} is…|A surprise detour~A handwritten itinerary~A sunrise-to-sunset adventure~A quiet night in, planned in detail|What’s the most romantic plan anyone has made for you?
At dinner, what small gesture would charm {who} most?|Sharing a favorite dish~A hand across the table~Full phone-free attention~A story saved for the occasion|What makes a meal feel special instead of routine?
A perfect last hour of a date for {who} is…|A slow walk home~Dessert and long talk~Dancing somewhere quiet~A lingering goodbye at the door|How do you like a great night to end?
For {who}, the best romantic lighting is…|Flickering candles~String lights outdoors~City glow through a window~One warm lamp|Which place has had the best atmosphere you’ve shared?
Imagine a surprise date planned for {who}. It would include…|A mystery destination~A picnic with a view~A night of stargazing~A homemade, themed evening|What surprise would make you feel truly thought of?
How would you describe {whose} idea of a romantic gesture?|Grand and cinematic~Small and thoughtful~Funny and personal~Quiet, steady and reliable|What small gesture landed bigger than expected?
Which season feels most romantic to {who}?|Warm summer nights~Golden autumn afternoons~Snowy, cozy winter evenings~Fresh, flowery spring days|Which season-specific memory would you love to relive?
For a perfect night in, which plan suits {who} best?|Cooking something slow together~A movie marathon under a blanket~Music, candles and conversation~Board games with playful stakes|What stakes would you add to a game night?
Ask {who} one first-date question: which would be the most fun?|What’s a dream trip?~What’s a hidden talent?~What’s the happiest memory?~What’s a guilty pleasure?|What’s the best question you’ve ever been asked on a date?
If a movie moment came true, which one would delight {who} most?|A rain-soaked reunion~A slow dance in the kitchen~A heartfelt speech~A surprise at the airport|Which film couple would you two secretly want to be?
If a first kiss ever happens, which moment suits {who} best?|A quiet pause at a doorstep~A spontaneous moment mid-laugh~Under city lights after a long walk~A slow build over a long evening|If the moment is right, what makes it feel that way?
Picture a weekend away: which setting is most romantic to {who}?|A cabin with a fireplace~A beach at golden hour~A new city to wander~A hotel with a view|Where would you go for a weekend away, no limits?
Given more free time, which romantic habit would delight {who}?|Long, slow breakfasts~Dancing around the living room~Writing little notes~Evening walks with no phones|Which of those could you two start this week?
Praise that stays with {who} longest is…|Words about character~Remarks about looks~Praise for hard work~A funny, affectionate observation|What’s the nicest thing anyone has said about you lately?
After time apart, the best greeting for {who} is…|A big, tight hug~A long look and a smile~A kiss hello~A playful "finally"|What was the best reunion you’ve ever had?
Hugs feel best to {who} when they are…|Long and quiet~Big, with feet leaving the floor~Surprising, from behind~Quick, with a laugh|Where do you feel most comforted in a hug?
Of these touches, which is most comforting to {who}?|Fingers laced together~A hand on the back~Fingers through the hair~A head on a shoulder|What closeness feels best at the end of a long day?
Hand-holding for {who} feels best as…|Fingers fully interlocked~A loose, easy swing~A gentle thumb stroke~Held tight in a crowd|Where was your most memorable walk hand in hand?
A small show of affection that makes {who} smile most is…|Forehead kisses~A squeeze of the hand~A surprise hug~A playful shoulder bump|Which small affection do you wish happened more?
How does {whose} affection most often show up?|Words, said out loud~Touch, small and frequent~Thoughtful favors~Time, fully given|Which kind of affection did you grow up around?
After a rough day, which words would help {who} most?|Reassurance in a calm voice~Pride in how things were handled~A silly joke to lighten things~Quiet company, no words needed|What helps you most after a rough day?
Which kind of kiss is the most tender for {who}?|On the forehead~On the cheek~On the back of the hand~A slow, soft one on the lips|What’s the most tender gesture you can imagine, kiss or not?
To start a slow dance with {who}, the best move is…|An outstretched hand and a smile~A quiet invitation across the room~Music turned up softly~Just swaying in the kitchen|Which song would be your slow dance pick?
A softly spoken word that would melt {who} fastest is…|Gorgeous, said slowly~Brilliant, said proudly~Irresistible, said with a grin~Captivating, said up close|Which word would you want to be called most often?
What would make {who} feel most cherished on an ordinary Tuesday?|A note in a pocket~Breakfast waiting~A long, unexpected hug~A message in the middle of the day|What does feeling cherished look like in your routine?
The best kind of closeness for {who} is…|Side by side, quiet~Face to face, talking~Wrapped up, watching something~Wandering together, hand in hand|Which of those do you two do most?
When a compliment lands on {who}, the usual reaction is…|Deflects with a joke~Blushes and smiles~Says thanks and means it~Returns one right back|Which compliment have you had trouble believing, and why?
A thoughtful goodnight for {who} would look like…|A lingering hug at the door~A sweet voice message~A forehead kiss~A walk to the car, no hurry|What’s a goodnight ritual you secretly treasure?
A harmless pang of jealousy would stir in {who} when…|Someone laughs too hard at a joke~A stranger flirts in plain sight~A very old friend gets very close~An inside joke gets missed|What helps a little pang pass quickly?
What does playful jealousy look like on {who}?|A raised eyebrow and a smirk~Suddenly staying close~Teasing about it later~A dramatic, joking sigh|What’s the funniest jealous moment you can recall, yours or anyone’s?
Where does {whose} competitive streak land?|Quietly competitive, never admits it~Loudly competitive, loves trash talk~Competitive only about trivia~Not competitive, but secretly counting|What would you gladly compete over, just for fun?
{Whose} winning style in a friendly game is…|Gracious, with a smile~A dramatic victory lap~Silent, smug satisfaction~Immediately asking for another round|Who deserves a rematch right now, and over what?
In a playful rivalry with {who}, the banter sounds like…|Friendly trash talk~Fake dramatic gasps~Scorekeeping in a notebook~Bets with silly stakes|Which running rivalry between you two deserves a trophy?
If someone flirts nearby, what would reassure {who} most?|A squeeze of the hand~A knowing glance~A private joke afterward~An easy shoulder to lean on|What kind of reassurance feels natural for you to give?
How would you describe {whose} protective side?|Calm, always scanning the room~Fiercely loyal, in words~Practical, with plans and backups~Gentle, with a steady hand|When did you last feel looked after in a good way?
Hardest for {who} to admit is a harmless envy of…|A friend’s spotlight~A stranger’s perfect hair~Someone’s effortless charm~A great trip in the feed|What are you quietly envious of, and a little amused by?
At a party, what’s {whose} secret strategy for winning the room?|Telling the best story~Asking the best questions~Wearing the boldest piece~Starting the dancing|Who wins a room best, and what’s their trick?
After a silly argument, winning over {who} takes…|A sincere, simple apology~A joke that breaks the tension~A small, thoughtful treat~A long hug with no words|What helps you reset after a spat?
In a flirting contest, what’s {whose} secret weapon?|That smile~A razor-sharp wit~Eye contact held too long~Total, unbothered confidence|What’s the one move you’d be too shy to try?
Hardest to take from {who} is shared territory like…|The favorite spot on the couch~The good blanket~The window seat~The last bite|What do you each guard, and who gives in first?
To a celebrity-crush tease, the best comeback for {who} is…|Total, shameless honesty~A dramatic eye roll~Flipping it back with a grin~A long, serious defense|Which famous face would your partner have to hear about?
Taken most seriously by {who} is the friendly rivalry over…|Favorite sports team~Best cook at the table~Fastest at the crossword~Owner of the best playlist|Which small rivalry of yours deserves a final showdown?
Say a little possessiveness showed up toward {who}. What would it look like?|Introducing proudly to everyone~A hand held in a crowd~An arm draped around the shoulders~A knowing smile across the room|Which public moment of closeness feels good and not too much?
At what moment of an ordinary day does the spark hit {who} hardest?|First thing in the morning~Over a midday message~Cooking side by side~Right before sleep|Which ordinary moment from today would you replay?
Which look is most unmistakably {whose}?|The raised eyebrow~The slow smile~The "time to go" glance~The suppressed laugh|Which look do you two share that needs no words?
Charged inside jokes for {who} usually begin with…|A public blunder~An embarrassing origin~A moment nobody else got~Something that keeps growing|Which inside joke should have its own holiday?
Side by side, which chore feels most flirty with {who}?|Cooking dinner~Driving somewhere new~Running errands~Folding laundry|Which dull task becomes fun with the right person?
What would a charged silence feel like with {who}?|Comfortable, no words needed~Teasing, with a smirk~Warm, full of eye contact~Electric, just a little dangerous|Describe a silence that said everything.
The most charged moments with {who} usually happen…|In the kitchen, late at night~In a crowded room, eyes meeting~In the car, singing along~Over a long, easy conversation|Which of those happens most often for you two?
Deep down, {whose} most charming everyday habit is…|Humming while busy~Pushing hair back absentmindedly~Narrating small observations~Laughing before the punchline|Which tiny habit of your partner would you miss most?
Early in the morning, {whose} mood is usually…|Sleepy and cuddly~Chatty and bright~Quiet and slow to start~Sneakily plotting a surprise|What’s your perfect lazy morning?
{Whose} texting energy feels like…|A slow burn, one line at a time~Rapid-fire and full of nonsense~Short but always memorable~Voice notes and long stories|What’s the best text exchange you’ve ever had?
Most intimate to {who} would be a shared ritual like…|Reading aloud to each other~A late-night snack run~A weekly walk with no phones~A silly handshake at greeting|What tiny ritual do you two have, or want?
Nothing gets {who} laughing harder than…|Silly wordplay~Dry observations~Absurd stories~Perfectly timed sarcasm|What joke made you both laugh until it hurt?
Goosebumps would most likely come for {who} from…|A song that fits perfectly~A hand brushing past~A whispered private joke~A sudden, mutual glance|When did you last feel an unexpected shiver of connection?
Captured in two words, {whose} presence is…|Quietly magnetic~Warmly cozy~Playfully electric~Softly mischievous|Which phrase would you pick for the two of you together?
Back home after a long day, what brings the spark back for {who}?|A long, unrushed hug~Sitting close without talking~Trading the day’s highlights~A joke that’s only funny late|What end-of-day habit would you hate to lose?
Midweek, which surprise would light a spark for {who}?|A love note in a bag~A sudden dance in the kitchen~An unexpected invitation out~A sweet text mid-meeting|What unexpected moment last made your heart skip?
Which kind of night in suits {who} best?|Candles, a playlist, and no rush~Cooking together, then lingering at the table~A film nobody really watches~Lazy, laughing, and unplanned|What would your perfect slow evening include?
{Whose} ideal pace for a close evening is…|Slow and drawn out~A gradual warm-up, then following the mood~Whatever the moment calls for~Unhurried, with plenty of pauses|When did an evening move at exactly the right speed?
What helps {who} unwind at the end of a long day?|A hot shower and quiet~Being listened to without advice~A long hug at the door~Comfort clothes and a blanket|What’s your fastest way to leave the day behind?
Pick the soundtrack for {whose} perfect quiet night in?|Slow jazz and low voices~An old favorite album~A playlist built on a whim~Rain on the window, no music|Which song instantly shifts your mood?
When the house finally goes quiet, what sparks something for {who}?|A look across the room~A shared joke nobody else would get~Soft music drifting on~Being asked how the day really went|What moment of the day do you wish lasted longer?
If the evening had a tempo, which would suit {who}?|A slow, swaying ballad~A steady, easy groove~An upbeat, playful rhythm~A slow start that builds|When do you two fall into the same rhythm?
How much planning suits {who} when a special night is coming?|A full plan, down to the playlist~A rough outline with room to improvise~No plan, just the mood~One small surprise held in reserve|What’s the best surprise anyone has planned for you?
Picture a bedroom made inviting for {who}: what detail stands out?|Fresh sheets and a soft blanket~Warm lighting and clear floors~Quiet, with phones banished~A calming scent in the air|What small detail makes a space feel like yours?
On a slow Sunday afternoon, which mood would feel perfect to {who}?|Warm and sleepy~Playful with a hint of mischief~Quiet and a touch romantic~Easy, with no schedule at all|What does your ideal lazy Sunday look like from start to finish?
{Whose} favorite spot for unwinding together is…|The couch, wrapped in one blanket~The kitchen, snacking at midnight~A balcony under the stars~Bed, with the door closed|Where do conversations get most honest for you?
Imagine a scent chosen for {who}: what would it be?|Warm vanilla and amber~Clean linen and soap~Woodsmoke and cedar~Fresh flowers in a vase|What smell sends you straight back to a happy memory?
For a weeknight made special, what matters most to {who}?|Dinner by candlelight at home~A walk and a late dessert~Every screen put away~A handwritten note on the pillow|What’s the smallest thing that ever made a night feel special?
{Whose} version of a slow dance at home would be…|Swaying in the kitchen to the radio~Barefoot in the living room~A goofy spin that ends in laughter~Simply standing close and still|What song would you pick for a dance at home?
After a long week, what’s the ideal start to the weekend for {who}?|A quiet dinner for two~A lazy, unscheduled morning~Friends first, then a late return~Dressing up and heading out|When does a weekend truly begin for you?
For setting the mood, which tiny detail counts most to {who}?|Dimmed lights and a lit candle~A fresh playlist ready to go~A tidy, welcoming room~A cup of tea made without asking|What tiny detail has made you feel looked after?
{Whose} flirting is best described as…|Teasing and a little sly~Warm and straightforward~Subtle, easy to miss~Bold and impossible to miss|When did a flirty moment catch you off guard, in a good way?
Which signal would be easiest for {who} to read?|A long, lingering look~A lowered voice~A sudden, soft smile~A quiet "Come here"|What signal do you wish were easier to read?
What kind of compliment lands best with {who}?|Specific and a little unexpected~Whispered when nobody expects it~Said plainly, with steady eye contact~Delivered with a teasing grin|What compliment do you still remember word for word?
If desire had a language, what would be {whose} native tongue?|Nearness and touch~Spoken or written words~Glances across a room~Showing up with a plan|Which of those would you like to speak more fluently?
How would {whose} perfect invitation to a quiet night sound?|A playful challenge~A soft, direct question~A raised eyebrow and nothing said~A whispered hint after dinner|What’s the sweetest invitation anyone has ever given you?
What makes {who} feel truly noticed?|Someone remembering a small detail~A compliment from out of nowhere~Being looked at, not past~A new outfit spotted at once|Which detail about you do you secretly love having noticed?
Which look makes {who} feel most confident?|A sharp jacket or sleek dress~An oversized, soft sweater~Bare feet and a silk robe~Dressed up for no reason|When did what you wore change how the night went?
When chemistry is in the air, which move would melt {who}?|A slow smile across the table~A text that says only "Later?"~A hand held a beat too long~A quiet whisper near the ear|What’s the best "later" you have ever been promised?
Describe {whose} way of showing interest?|Quietly magnetic and focused~Mischievous and playful~Soft, sincere, and steady~Intense, with no apologies|Which description would you secretly love to be known by?
Pick the best wordless way to say "I’m interested" to {who}?|Steady eye contact~Sitting just a little closer~Dressing up a touch~A slow, knowing smile|What look have you never forgotten?
Around what time does a flirtatious mood find {who}?|Morning, half-asleep and soft~A long afternoon lunch~Late at night, after the dishes~Whenever the room goes quiet|When do you feel most playful, and why?
Name the kind of attention that makes {who} lean in?|Full focus, phone away~Curious, thoughtful questions~A tease with a smile~A calm, steady presence|What’s the best conversation that left you wanting more?
Small habits give a lot away, so which one gives away {whose} interest?|Leaning in to listen~Fiddling with a ring or sleeve~Holding a steady gaze~Finding excuses to stand close|What tiny tell do you think gives you away?
Say a message pops up: which one would make {who} blush and smile?|A sly, flirty one-liner~An old inside joke with a twist~A memory of a great night~A simple "Come home soon"|Which message from the past still makes you smile?
Pet names: which would suit {who} in a soft, private moment?|Something sweet and old-fashioned~A silly nickname nobody else knows~A first name, said slowly~No pet name at all, please|What names do you secretly love being called?
To say "slower" gracefully, what’s the best approach for {who}?|A whispered "Let’s slow down"~A calm, simple "Slower, please"~A smile and a gentle pause~A playful "Not so fast"|What helps you feel safe saying what you need?
How would {whose} clearest "yes" sound?|A warm, enthusiastic "Yes!"~A smile and a "Come here"~A quiet "Yes, please"~"Absolutely", with a grin|What makes a yes feel real rather than polite?
Choose the reply to "not tonight" that would feel best to {who}?|A hug and a change of plan~Warm understanding, no questions~A rain check offered lightly~A cozy show and snacks instead|What makes saying no feel easy rather than awkward?
Which sign would tell {who} that a pause is needed?|A sudden, heavy quiet~Tense shoulders~A forced smile~A distracted, faraway look|How could you two check in without breaking the mood?
Where is the easiest place for {who} to bring up something new?|On a walk, side by side~Over a meal at home~Lying in the dark, voices low~In a written note, ahead of time|What helped you share something awkward in the past?
To land well with {who}, how should a request be phrased?|Curious, framed as a question~Direct, brief, and warm~Hinted at first, asked later~Light and a little funny|What’s the nicest way anyone has asked you for something?
Pick the check-in that would feel most natural to {who}?|A quick, smiling "Good?"~A whispered "Still okay?"~A raised eyebrow and a nod~A gentle "Say if anything changes"|How do you like to be asked how you’re doing?
{Whose} comfort zone for serious talk is…|Face to face, eyes meeting~Side by side, looking ahead~In the dark, voices low~Over text, where words come easier|What would make a big talk feel lighter?
When it comes to saying what feels good, what helps {who}?|Feeling safe from judgment~A relaxed, playful setting~Being asked directly and kindly~Time to think before answering|What’s something you have learned to ask for?
If a break were needed, what would be the smoothest signal for {who}?|A shared code word~A simple "Hold on a moment"~A quick laugh and a breather~A gentle squeeze of the hand|What would be a funny code word for you two?
After a lovely night, what feedback feels best to {who}?|A warm "That was lovely"~Gentle specifics about what worked~Playful teasing the next day~A smile across the breakfast table|What’s the best thing anyone has said after a lovely evening?
When a new idea comes up, what puts {who} at ease?|Time to think it over~A gentle explanation first~A clear, easy option to say no~Starting small and seeing how it feels|Which new idea would you like to hear about from each other?
Which phrase would {who} most appreciate hearing?|"No pressure, ever"~"Take all the time needed"~"Say the word and plans change"~"Everything is fine as it is"|Which of those do you wish more people said?
In the moment, what makes it easier for {who} to speak up?|A relaxed, humorous mood~Knowing honesty won’t start a fight~Being asked with real curiosity~A history of being heard|When did you last speak up and feel good about it?
Name the topic that would be easiest for {who} to open up about?|Favorite kinds of evenings~Mood and pace~Little things that feel nice~Something worth trying again|Which topic would you like to talk about more often?
Pick the cuddle style that suits {who} best?|Spooning, wrapped up tight~Head resting on a chest~Tangled legs, side by side~Holding hands from separate pillows|What’s your favorite way to fall asleep?
Right after a close evening, what would feel best to {who}?|Water and a quiet moment~Cuddling and soft talk~A snack and a laugh~A shower, then sleep|What makes the quiet after a close night feel good?
How would {whose} ideal morning after begin?|Coffee in bed, no rush~A lazy chat before getting up~Sleeping in, then pancakes~A walk and a big breakfast|What’s on the menu for your dream lazy morning?
Before the day begins, which ritual would feel best to {who}?|A long hug before getting up~Hot drinks delivered quietly~Music and easy chatter~Shared silence, window open|What small ritual makes a day better?
After a long day, what kind of closeness would feel best to {who}?|A tight, quiet hug~Feet tucked together on the couch~Talking with a head in a lap~Close, but each with a book|What’s the easiest way for you two to reconnect?
When a close night ends, {whose} comfort of choice is…|A big blanket and soft words~A warm snack in the kitchen~Fresh air and a quiet laugh~A long hug with no talking|What helps you feel looked after?
Right before sleep, what soothes {who} most?|Slow breathing together~A gentle hand on the back~A story or podcast~Quiet, a pillow, lights off|What’s the last thing you want to hear at night?
How should the last five minutes before sleep feel for {who}?|Whispers about the day~Silence while holding hands~A shared laugh~A goodnight kiss, then lights out|What was the best goodnight you’ve ever had?
At the start of a shared morning, what would be the best part for {who}?|The stretch and sleepy smile~The first hot drink~Soft light through the curtains~The chance to stay in|Which moment of a morning would you stretch out longer?
In the morning, what’s the nicest goodbye for {who}?|A long hug at the door~A lingering kiss and a wave~A joke to leave on~A note on the counter|What goodbye do you still remember?
Once the lights are low, what words would sound best to {who}?|Soft, sincere compliments~Plans for the weekend~Stories from long ago~Nothing but easy breathing|What do you wish someone would whisper?
{Whose} ideal day after a lovely night is…|Quiet, easy, and affectionate~Full of inside jokes and smiles~Productive, with a glow underneath~Lazy, with no plans at all|What’s the best afterglow you can remember?
Imagine the perfect wake-up for {who}: what’s in it?|Gentle kisses on the shoulder~Sunlight and a slow stretch~A tray with coffee~A soft song playing|What wake-up routine do you miss from a trip?
Afterward, which little gesture makes {who} feel cared for?|A cool cloth and a blanket~Fresh towels set out~A fluffed pillow~A cup of tea|What little gesture of care sticks in your memory?
For a "stay in bed" weekend, what would suit {who} best?|Breakfast brought up on a tray~Books and music all day~Movies on a laptop~Naps and deep talk|What would you bring to the perfect lazy weekend?
What would make {who} feel safe being vulnerable?|Being listened to without fixing~Total privacy, doors closed~A calm, patient tone~Knowing secrets stay put|Who has made you feel safest to be yourself?
Which kind of trust matters most to {who}?|Secrets kept safe~Honest answers, even awkward ones~Support through mistakes~Boundaries respected without arguments|When did trust deepen between you two?
On an insecure day, how can someone best reassure {who}?|Plain, spoken words~A long hug~A distraction and a joke~Quiet company|What helps you remember you’re loved on tough days?
If someone wanted to earn a confidence from {who}, what works best?|Slowly, by being consistent~By sharing something first~By listening more than talking~By never repeating it|What do you share only with people you trust?
Picture a private sanctuary for {who}: what does it look like?|A bath with the door shut~A quiet corner with a book~The car with music on~Under a blanket, phone off|Where do you go to recharge?
With friends, how much about private moments feels right to {who}?|Nothing at all~Only light, funny hints~Real talk with one trusted friend~Whatever stays kind and respectful|What do you keep just between you two?
Of all the ways to open up, which would be hardest for {who}?|Admitting an insecurity~Asking for what is wanted~Being seen tired and messy~Asking for help out loud|What would make being open feel a little easier?
When {whose} guard is up, what lowers it?|Humor and kindness~Space and patience~Honesty first, no judgment~A steady hand to hold|What melted your guard early on?
How should {who} be thanked for sharing something personal?|A calm "Thanks for sharing"~A tight hug~Quiet understanding~A gentle follow-up question|What’s the best response you’ve had to something honest?
Pick the guilty pleasure most likely to be confessed by {who}?|Trashy reality TV on repeat~A very cheesy playlist~Midnight snacks in bed~Romance novels with the cover hidden|What guilty pleasure of yours deserves a spotlight?
Day to day, what does {whose} trust look like?|Handing over a phone without worry~Leaving a diary lying open~Sharing a hard truth early~Relaxing fully in shared silence|What moment showed you that trust had grown?
How should an apology reach {who} after a misstep?|Direct, with no excuses~A hug first, words later~A small, thoughtful gesture~Humor, once things cool down|What’s the best apology you have received?
Name the privacy rule that matters most to {who}?|Phones stay out of private moments~Doors closed, always~What is said stays here~Nothing shared with friends|Which privacy rule would you add for you two?
Of all the old memories, which would embarrass {who} most?|A clumsy first date~A speech gone wrong~A terrible dance move~A wardrobe malfunction|Which embarrassing memory do you now find funny?
Behind a closed door, what reassures {who} that privacy is real?|A locked door and silent phones~Low lights and a hush~Trust built over time~A shared promise to keep it close|What helps you feel truly alone together?
What spontaneous plan would excite {who} most?|A surprise weekend away~A late drive with the windows down~Dessert for dinner~A last-minute dance in the kitchen|What’s the most spontaneous thing you’ve ever done?
Which tasteful bit of mischief would delight {who}?|A sly note tucked in a pocket~A secret signal across a crowded room~A whispered dare at dinner~A playful bet with a sweet prize|What dare would make you laugh out loud?
If a playful dare were offered to {who}, which would be accepted?|A slow dance in the living room~A staring contest ending in a kiss~A round of unfiltered truths~A blindfolded snack taste test|What dare would you offer each other?
Regular date nights could feel daring: what would do it for {who}?|Dressing up in costumes~Dancing in public~Leaving early for a private surprise~Swapping dinner for karaoke|When did a night out surprise you?
{Whose} playful side comes out most when…|There’s a friendly challenge~The music is loud and the floor is open~Everyone else is laughing~Nobody else is around|What brings out your mischievous side?
At home, which unplanned moment would feel like a gift to {who}?|A dance break in the kitchen~An impromptu blanket fort~A midnight picnic on the floor~A bath drawn without warning|What spontaneous moment at home would you like more of?
What risk feels exciting but safe to {who}?|A new restaurant on a whim~A sunrise hike~Dinner on the roof~A hobby neither has tried|What’s a safe thrill you’d love to try?
If a daring surprise were planned for {who}, which would thrill most?|A secret trip with a note~A scavenger hunt ending in a kiss~A fancy dinner in disguise~A rooftop night under a blanket|What’s the best surprise you have ever planned?
When it comes to heat, which kind suits {who} best?|A slow burn over days~A sudden spark, no warning~A steady, warm simmer~A flash, then soft calm|When did a slow burn turn into a spark?
What’s the best use of a surprise free night for {who}?|Dinner out, dressed up~An impulsive drive~A blanket-covered film marathon~A long, lazy bath and music|What would you do with a free night together?
A surprise is coming: how should it be presented to {who}?|With a blindfold and a hush~A cryptic note first~A big reveal and a laugh~Quietly, over breakfast|What’s the best reveal you’ve had?
For a daring but tasteful outfit, what would suit {who} best?|A sleek, tailored suit~A silky robe~Something bold and red~A vintage dress or jacket|What outfit makes you feel unstoppable?
Given a free night of "what ifs", which topic would be most fun for {who}?|A secret getaway somewhere new~A night out in costume~A dance class for two~A moonlit stroll after midnight|Which "what if" would you like to turn into a plan?
Think of a moment that feels electric: what creates that for {who}?|A well-timed pause~A teasing remark~A look held a beat too long~Turning the music up|What makes a moment feel electric to you?
Give {whose} wild side a nickname: which fits best?|The charming rascal~The quiet storm~The lively spark~The slow-burning flame|What’s the wildest thing you’d happily admit to?`,
};
export const bothSidesCards = Object.entries(packs).flatMap(([heat, text]) =>
  text
    .trim()
    .split("\n")
    .map((line, i) => {
      const [question, choices, followUp] = line.split("|");
      return {
        id: `bothsides-${heat}-${String(i + 1).padStart(3, "0")}`,
        kind: "bothsides",
        heat,
        text: question,
        options: choices.split("~"),
        followUp,
      };
    }),
);
