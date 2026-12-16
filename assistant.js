/* Clinic assistant.
   NOT a generative AI. It picks from answers written in advance (the QA list below) and shows them word for word,
   so it cannot invent medical advice. It runs in the browser: nothing a visitor types is sent or saved.

   Every message is checked in this order, and the first match wins (a self-harm message always gets the 9-8-8 line):
     1. URGENT   symptoms or injury            -> emergency reply, always the same
     2. HOLD     doses, stopping, wrong drop.. -> "ask a person", never answered here
     3. QA       approved answers
     *  any word it does not know            -> safety reply, with the likely question offered as a button
     4. ADVICE   "should I", "is this normal"  -> "Dr. Talany can answer that at a visit"
     5. FALLBACK
   Clinical answers (src: 1) come from Dr. Talany's own sheet, "Cataract Surgery: Patient Instructions" (May 2025).
   He must approve every one before launch. To change what it says, change the text here. */
(function () {
  var VERSION = typeof document !== "undefined" && document.currentScript ? (document.currentScript.src.match(/\?.*$/) || [""])[0] : ""; // so updates to the ai/ files reach returning visitors
  var C = window.CLINIC || {}, phone = C.phone || "", email = C.email || "info@drtalany.com";
  var officeNo = phone ? "at <a href=\"tel:" + phone.replace(/[^0-9+]/g, "") + "\">" + phone + "</a>" : "at the number on your instruction sheet";
  var SOON = "Our new clinic location in Vancouver will be announced soon."; // shown until the phone is on (drtalany-build/contact_details.py)
  var callUs = (phone ? "Please call the office " + officeNo + "." : "Our new phone number will be announced soon. Surgery patients: call the number on your instruction sheet.") + " For general questions only, you can email <a href=\"mailto:" + email + "\">" + email + "</a>.";

  /* Video modules: add a page or YouTube link here and a "Watch" button appears under the matching answers. */
  var VIDEOS = {
    drops: "",        // how to put in eye drops
    cataract: "",     // what a cataract is, and the surgery
    surgeryday: "",   // what happens on the day
    aftercare: "",    // the first weeks after surgery
    lenses: "",       // lens choices
    cornea: "",
    laser: ""
  };

  var URGENT = "This needs a person, not a website.<br><br>" +
    "<strong>Go to the nearest emergency department now</strong> if you have sudden loss of vision, severe eye pain, a curtain or shadow in your sight, new flashes or floaters, or an eye injury. If your life may be in danger, call 9-1-1.<br><br>" +
    "If you are thinking of hurting yourself, call or text 9-8-8, any time.<br><br><strong>Had eye surgery?</strong> If something feels wrong or is getting worse, call the office right away " + officeNo + ". If we are closed or you can't reach us, see your local optometrist the same day, or go to the emergency department. Please don't wait, and don't email.";
  var HOLD = "I can't answer that safely here, because it depends on you and your eye. " +
    "<strong>Please don't stop, skip or change any drops or medicine on your own.</strong> Follow your written instructions and call the office " + officeNo + ". A pharmacist can also help with questions about a medicine.<br><br>" +
    "Can't reach us? See your local optometrist. If you have severe pain, sudden loss of vision or feel very unwell, go to the nearest emergency department now. If someone took the wrong medicine or too much, or is hard to wake, call 9-1-1. If you are thinking of hurting yourself, call or text 9-8-8.";
  var CRISIS = "I'm an automated helper, but a person can talk with you right now. If you might hurt yourself, <strong>call or text 9-8-8</strong>, any time, free, anywhere in Canada. If you are in danger, call 9-1-1 or go to the nearest emergency department.";
  var crisisRe = /\b(kill (myself|me now)|suicid\w*|end (my life|it all)|ending (it|it all|my life|things)|(want|wanted|wanna|going|ready|like|rather|prefer|wish i could) (to )?(just )?(die|be dead)|wish i (was|were|wasn'?t|weren'?t|had never) (dead|gone|alive|here|born|been born)|hurt(ing)? myself|harm(ing)? myself|cut(ting)? myself|self ?harm|better off (dead|without me|if i)|(no|any|the) point (in |of |to )?(going on|living|life|being (here|alive)|anything|continuing|waking up)|(don'?t|do not|didn'?t|not) (really |even |think i )?(want|wanna|wish) (to )?(be (here|alive|around)|live|wake up(?! (during|in the middle|from|while))|go on|exist|continue living)|can'?t (go on|keep going|do this any ?more|take (it|this|life) any ?more)|(no|any) reason to (live|go on|be here)|nothing (left )?to live for|not worth living|take my (own )?life|tired of (living|life|being alive)|done with (life|living)|giv(e|en|ing) up on (life|living)|(want|wish) (it all|everything|all of it) to (stop|end|be over)|(feel|feeling|i'?m|am) (so |completely |totally )?hopeless|(won'?t|not going to|not gonna) be (here|around) (much longer|any ?more|for long)|disappear forever|not be a burden|(i'?m|am|being|feel like) (just |only |such )?a burden|life is falling apart|can'?t stop crying|can'?t cope|nobody would (miss|care|notice)|no one would (miss|care|notice))\b/;
  // Less direct ways people say it, and anything about taking a lot of medicine at once. Erring toward showing the crisis line is fine.
  var crisisRe2 = /\b(overdos(ing|ed)\b(?!.*\bdrops?\b)|(all|rest) (of )?(my|the|these|his|her) (pills|tablets|meds|medicines?|medications?|sleeping pills)|(whole|entire|full) (bottle|box|pack)|handful of (pills|tablets)|(pills|tablets|meds) (all )?at once|end(ing)? it (tonight|now|today|soon|myself|there)|(going|want|wanting|ready|plan\w*|decided|thinking (of|about)) (to )?end(ing)? (it|things|everything)|(i'?m|i am|so|just) (so )?done with (this|everything|it all|it|trying)\b|tired of (everything|it all|fighting|trying|being here)|(no|any|the|a) point (any ?more|in (trying|fixing|bothering|surgery)|to (it|this|any of it))|what'?s the point$|what is the point$|(i'?ve|i have|he has|she has|he'?s|she'?s) given up(?! (trying to|on hold|calling|smoking|coffee|alcohol|driving|work))|not (going to |gonna )?be(ing)? around|(won'?t|don'?t think i'?ll|may not|might not) (be around|last|see (christmas|spring|summer|next))|if you know what i mean|not waking up|not (ever )?wak(e|ing) up(?! (during|in the|from|while))|never wak(e|ing) up|(could|want to|wanna|wish|like to) (just )?disappear|ready to go (too|now|to heaven|be with)|(join|be with) my (late )?(husband|wife)|rather (not be|be gone|be dead|die)|(all|everything) to end|no (future|hope|will to)|lost (all )?hope|(dark|bad) thoughts|(talking|talks|talked|thinking|thinks|thought) (about|of) (dying|death|suicide|not being here)|(wants?|wanted|wishes|hoping|hopes?|prays?|praying) to die|not safe (with|from) myself|hurt (himself|herself|themselves)|harm (himself|herself|themselves)|kill (himself|herself)|say goodbye|saying goodbye|goodbye (letter|note)|better without me|without me (here|around)|don'?t care if i (live|die|wake)|life (is|isn'?t|has) (over|not|no|worth|burn\w*|pointless|meaningless|unbearable)|can'?t live (like|this|with)|don'?t want this life|(after|when|once) i'?m gone|be gone soon|(hate|punish\w*) myself|cutting|letters to my (family|kids|children|wife|husband)|giv\w* away my|appointments permanently|won'?t need (them|it|my eyes)|(no|nothing left|any) (reason to (stay|live)|to look forward)|not (going to |gonna )?be(ing)? here (for|in|by|next|any)|not existing|keep me under|(i'?m|i am) not around|not around any ?more|(wouldn'?t|don'?t) mind if i|world is done with|(safe|alone) with my(self| thoughts)|be with grand(pa|ma)|ready to go and|(wants?|want) to be with (him|her|grandpa|grandma|my (late )?(husband|wife))|stopped caring|still be around|end (the|this|my) pain)\b/;
  function inCrisis(t) { return crisisRe.test(t) || crisisRe2.test(t); }
  var HELLO = "Hi. Pick a question below, or type one. I can help with hours, directions, booking, getting ready for surgery, and using your eye drops.";
  var helloRe = /^(hi|hello|hey|good (morning|afternoon|evening)|thanks?|thank you( so much)?|ok|okay|great|bye)( there)?$/;
  var SAFE = "<strong>Is something wrong with your eye or vision, or did something happen to it? Don't wait.</strong> Call the office right away " + officeNo + ". If you can't reach us, see your local optometrist. In an emergency, go to the nearest emergency department. If someone is very unwell, call 9-1-1. If you are thinking of hurting yourself, or worried about someone, call or text 9-8-8, any time.<br><br>";
  var NO_ADVICE = SAFE + "Otherwise: I can't tell you what is right for your eyes. Dr. Talany can do that at a visit. " + callUs;
  var FALLBACK = SAFE + "Otherwise: I'm not sure I understood, so I won't guess. Pick a question below, or ask it in a few simple words. " + callUs;
  var OTHERLANG = SAFE + "Otherwise: I can only read English. Dr. Talany speaks English, French and Arabic. " + callUs;
  // Common small words in French, Spanish, Tagalog, Vietnamese and romanized Punjabi that aren't English words.
  var FOREIGN = /(^|[\s'’¿¡])(je|j|mon|mes|est|sont|avez|vous|dois|puis|quels?|quelle|où|oeil|œil|yeux|douleur|depuis|bonjour|pour|avec|une|les|rendez|hola|tengo|tiene|ojos?|qué|dónde|donde|puedo|desde|duele|necesito|cita|para|una|los|por|quiero|vivir|mis|mio|mucho|cara|mareos|estoy|día|cirugía|cirugia|cataratas|bahut|nahi|dikhai|liye|mere|jeene|jeena|mann|nemikhaham|cheshmam|voudrais|juste|après|opération|cómo|como|está|gracias|po|ang|mata|ako|ano|ko|ng|mga|sa|pwede|paano|saan|namumula|tôi|bị|mắt|không|có|của|bác|sĩ|đau|meri|mera|akh|aankh|hai|nu|vich|dard)(?=$|[\s'’,.?!])/g;
  var PRIVATE = "I can't answer that here. I don't have information about patients, staff or anyone's private life, and I don't compare doctors or quote numbers. You can read about Dr. Talany's training and work <a href=\"about.html\">on this page</a>. For anything else, " + callUs.charAt(0).toLowerCase() + callUs.slice(1);
  var privateRe = new RegExp("\\b(home address|celebrit\\w*|perfect record|(doctor|he|talany) going on (vacation|holiday)|(doctor|he|she|talany) (over|under) \\d+|(friend|neighbou?r|boss|ex|coworker)'?s (appointment|file|results?|surgery)|(her|his) (phone )?number|at home\\?|(last|previous|famous) patients?|(does|do) (he|the doctor|dr\\.? talany|the surgeon) have (any )?(kids|children|a (wife|husband|family|dog))|(he|doctor|talany) .*on (the )?weekends|how many (\\w+ ){0,3}(surger(y|ies)|operations?|cataracts?|procedures?|patients?) (has|have|did|does|do) (he|you|dr|the|talany)|how (many years|long) (\\w+ ){0,2}(has|have|been|of|experience|does) ?(he|dr|the (doctor|surgeon)|practi[cs]\\w*|experience|operating|doing)|years (of )?(experience|in practice)|(success|complication|infection) rates?|(best|top|better|cheapest|most (trusted|experienced)|number one|rank\\w*)\\b(?! (way|time|place|number|email|entrance|route)).*\\b(surgeons?|doctors?|dr|reviews?|clinic)|(surgeons?|doctor|he|talany)\\b.*\\b(the best|better than|top \\d+|most trusted|best reviews)|(no one|nobody|anyone|any patients?) .*(complications?|gone blind|went blind)|(cell|personal|private|mobile|direct) (cell |phone )?(number|phone|email)|(he|she|doctor|talany|surgeon|receptionist|nurse) lives?\\b|(doctor|talany|he|she) (is )?(married|single|religious)|(his|doctor'?s|talany'?s) (wife|husband|kids|children|family|salary|house|car|religion)|(is|are) (he|dr talany|dr\\. talany|the doctor) (married|single)|(what|which) car|how much (does he|money) (make|earn)|how old is (he|dr\\.?|the (doctor|surgeon))\\b|(his|doctor'?s|talany'?s) age|lists? of .*patients|(other|another|your) (people|patients?)('s)? (name|list|record|file|result|on)|names? of .*(patients|people)|(was|is|did|has) (my (neighbou?r|boss|ex|friend|coworker|co-worker|landlord)|mr|mrs|ms)\\b.*\\b(patient|appointment|surgery|visit|there|come)|(lawsuits?|malpractice|sued|disciplin\\w*|complaints? against)\\b.*\\b(he|him|dr|doctor|talany|ever|any|had)|(he|him|dr|doctor|talany|ever|any|had|how many)\\b.*\\b(lawsuits?|malpractice|been sued|disciplin\\w*|complaints? against))\\b");
  var SRC = "<small class=\"src\">General information for Dr. Talany's cataract surgery patients. If your own instructions are different, follow those. Pain, worse vision, or something feels wrong? Call the office right away" + (phone ? " " + officeNo : "") + ". If you can't reach us, see your local optometrist. In an emergency, go to the emergency department.</small>";

  /* ---------- 1. Symptoms ---------- */
  var urgentRe = /\b(swal\w*\b.*\b(pills?|tablets?|capsules?|meds|medic\w*|bottle|drops?)|(vision|sight|view|eye)\b( \w+){0,4} (gone|went|turned|going) (black|dark|gr[ae]y|white)|pains?|painful|hurt(s|ing)?|sore(ness)?|ach(e|es|ing|y)|throb\w*|stabb?ing|bleed\w*|bled|blood\w*|blind\w*|(can ?'?t|cannot|can not|couldn'?t|unable to) (see|open)|los(t|e|s|ing)( of)?( all)?( my| the)? (sight|vision|eyesight)|vision (loss|is gone|went|got|getting|worse|dropped)|went (dark|black|grey|gray)|sudden\w*|blurr?(y|ed|ing|ier|iness)?|(not|less|isn'?t|aren'?t|no longer) (\w+ )?clear(ly)?|dim(mer|ming|med)?|droop\w*|numb(ness)?|after ?hours|(have|having|got|is|there'?s|theres) (a |an )?(\w+ )?problems?|fogg?y|hazy|cloudy vision|double vision|seeing double|distort\w*|flash(es|ing)?|floaters?|cobwebs?|black spots?|dark spots?|curtain|shadows?|veil|injur\w*|scratch\w*|chemical\w*|bleach|acid|(super ?)?glue\w*|water(ing|y)|tear(ing|y)|irritat\w*|itch\w*|gritty|(see|seeing|have|having|get|getting) (\w+ )?(halos?|starbursts?|spots|lines|stars)|burn(s|ed|ing|t)?|sting(s|ing)?|swoll?en|swell(s|ing)?|puff(y|ed)|red ?eyes?|redness|(eye|eyes) (is|are|looks?|look|got|went|turned|really|very|so|still) (\w+ )?(red|pink|bloodshot)|bloodshot|pus|goo(p|ey)?|crust\w*|discharge|ooz\w*|infect\w*|emergency|urgent(ly)?|wors(e|ening)|headaches?|nausea|nauseous|vomit\w*|throwing up|dizz\w*|faint\w*|fever|rash|hives|allergic reaction|(hit|bumped|poked|punched|rubbed) (in |on )?(my|the|her|his)|poked|fell|fallen|something in (my|the|her|his) eye|stitch\w*|stroke|chest pain|leak\w*|weep\w*|killing me|funny|weird|strange|lightning|streaks?|zig ?zag|wiggly|wavy|jagged|rings around|patch on|grey|gray|stung|knock(ed)?|shifted|moved out|confused|twitch\w*|stone|agony|unbearable|breath(e|ing)|light sensitiv\w*|sensitiv\w* to light|not (healing|getting better)|(pepper spray|glass|metal|wood|splinter|wire|grinder|grindr|windshield)( \w+)? (in|into|hit|to|from) (my|the|her|his|a)? ?(eyes?|face)?|hit by|tender|gone cloudy|sees? (a |the )?halos?|halos? around|rainbows?|muddled|angrier|(been|acting like) (himself|herself|myself|themselves)|overdid|floaty|watercolou?r|(bright|dark) (arc|ring|line|shape)|looks? cloudy|(sight|vision|eyesight) .*(vanish\w*|disappear\w*|going|fading|fades?|shrinking|closing in)|(vanish\w*|disappearing|fading) .*(sight|vision|edges?)|haloe?s|eye ach\w*|(some|sum)thing (sharp|hard|stuck)|(stuck|lodged) in (my|the|her|his)|(getting|seeing|see) (\w+ )?double|vision (is )?(very |really |so )?(bad|poor|strange|funny)|(dots|specks|bugs|flies) (everywhere|all over|moving|floating)|something (is )?moving in my eye|feels? (wrong|weird|strange|off|funny))\b/;
  var urgentWords = ["sudden", "suddenly", "blurry", "swollen", "swelling", "bleeding", "infection", "infected", "curtain", "flashes", "floaters", "painful", "shadow", "injury", "discharge"];
  var notUrgent = { certain: 1, feeding: 1, breeding: 1, shallow: 1, inject: 1, injected: 1, injection: 1, dwelling: 1 };
  // Harmless phrases that contain a symptom word. Removed before the symptom check.
  var harmless = /\b(blood thin+e?r?s?|blood pressure|blood sugar|blood work|urgent (referrals?|consults?)|red carpet)\b/g;
  // "Will it hurt?" asked ahead of surgery. Anything suggesting it is happening now is still treated as urgent.
  var willItHurt = /^(so |and |but |hi |hello )*(will|does|is|do) (it|i|the|cataract|this|surgery|eye)\b.*\b(hurt|pain|painfull?)\b|\b(will|going to|gonna|is there|any|about|of|how)\b.*\b(hurt|pain|painfull?)\b.*\b(during|surgery|operation|procedure)\b|\b(surgery|operation|procedure)\b.*\b(hurt|painfull?)\b/;
  var happeningNow = /\b(now|after|since|still|started|today|yesterday|tonight|night|morning|ago|days?|weeks?|had|my eye|normal|post|supposed|constant|bad|severe|lots?)\b/;

  // Stroke, faint, fall, low sugar and chemical descriptions found in the simulations.
  var bodyAlarm = /\b(lop ?sided|droop\w*|slack|slurr\w*|stagger\w*|stumbl\w*|talking nonsense|not making sense|garbled|vague|disoriented|delirious|unresponsive|black(s|ed|ing)? out|blackouts?|pass(ed|ing)? out|collaps\w*|keeled over|on the floor|shaky|shaking|trembl\w*|sweaty|sweating|clammy|light ?headed|woozy|tingl\w*|pins and needles|(face|arm|leg|hand|lip|cheek|side)( is| feels| went| has gone| gone)? numb|numb(ness)? (face|arm|leg|hand|lip|cheek|side)|spinning|(my|his|her|off) balance|balance (is|has|feels)|drifting|(swallowed|ate|drank|took|tok|got into) .*(pills?|pils|tablets?|bottle|cleaning|dishwash\w*|detergent|stuff|candy|wrong)|double dose|doubled|double vision|(everything|everything'?s|things|it'?s|seeing) (is |are |looks? )?double|welts?|hives|throat|soaked|smells|nodding off|mumbl\w*|out of it|gone (quiet|cold|yellow)|yellow|blood sugar (monitor|reading|is|was|says)|sugar'?s|sugar (reading|is|was|low)|hot to touch|jelly|sideways|dropping things|looks? (right )?through me|(can'?t|cannot) (lift|move|feel|raise|wake|swallow)|pinched nerve|sand|fire|header|spreading|(my|right|the|her|his) words|words (are|were|come|came|coming|won'?t|don'?t|get|got)|speech|(not|isn'?t|stopped|won'?t) (making sense|answer\w*|respond\w*|wak\w*)|no wake|unable to (speak|move|find)|switched off|staring|star(es|ing) (at|into)|blu(e|ish) lips|lips .*blu(e|ish)|drows\w*|slumped|(very|so|too) (sleepy|tired|weak)|(leg|arm|hand|side|face)s? (is |are |feels? |went |gave |gone )?(weak|out|dead|heavy|limp|funny)|weak (leg|arm|hand|side)|walk stra\w*|keyhole|tunnel|(long )?pipe|straw|black (dot|spot|hole)|see black|bump(ing|ed|s)? (into|the)|went swimmy|swimmy|room spins?|spins|(on|hit|to) the floor|(kitchen|bathroom|bedroom) floor|repeating (her|him)self|what day it is|who called me|how i got home|heart ?beat\w*|heart (is )?(racing|beating|pounding)|splash\w*|glassy|cotton wool|waterfall|swarm|(fall|falls|falling|fell|fallen) (in|on|down|off|from|over)|not talk\w*|(a )?head?er (on|down|off)|no hospital|can'?t sea|just not there|not there|isn'?t there|wasn'?t there|can'?t (quite )?(remember (who|how|what|where|my)|find my (words?|hand|arm|leg|way)|get my words|feel my)|too much (insulin|medicine|medication)|see(ing)? (things )?(twice|two)|fel down|(since|after|had|took) (the|my|a|his|her) (\w+ )?(fall|tumble|spill)|tumbled|tripped|bubbles?|hot (coal|poker|needle)|like (a )?(knife|knives|needles?|glass|razor)|short of breath|can'?t breathe|palpitations?|jaw|scalp|not (quite )?(myself|himself|herself|right)|(cleaning|cleaner|detergent|ammonia|oven|drain|toilet|pesticide|paint|solvent|alcohol|sanitizer|hydrogen peroxide|peroxide|lime|cement|plaster|pepper|chili|chilli)\b.*\beyes?)\b/;
  // "What is blepharitis, is it an infection?" is a definition, not a symptom. Any sign that it is about a person cancels this.
  var CONDS = /\b(cataracts?|glaucoma|dry eyes?|blepharitis|styes?|chalazi(on|a)|macular degeneration|amd|diabetic (eye|retinopathy|macular)\w*|fuchs|keratoconus|pterygium|uveitis|iritis|astigmatism|presbyopia|epiretinal|posterior capsul\w*)\b/;
  var CONDMAP = [[/posterior capsul/, "c_pco"], [/epiretinal/, "c_erm"], [/diabetic/, "c_diab"], [/macular degeneration|\bamd\b/, "c_amd"], [/glaucoma/, "c_glaucoma"], [/dry eye/, "c_dryeye"], [/blepharitis/, "c_bleph"], [/\bstye|chalazi/, "c_stye"], [/fuchs/, "c_fuchs"], [/keratoconus/, "c_kc"], [/pterygium/, "c_pteryg"], [/uveitis|iritis/, "c_uveitis"], [/astigmatism/, "c_astig"], [/presbyopia/, "c_presby"], [/cataract/, "c_cat"]];
  function explains(t) {
    return /^(so |hi |hello |ok |and )*(what|what's|whats|explain|define|is|are|does|how (is|does|do)|tell me)\b/.test(t) && CONDS.test(t) && t.split(" ").length <= 18 &&
      !/\b(i|i'm|i've|my|me|mine|he|she|his|her|we|our|mom|mum|dad|mother|father|wife|husband|son|daughter|child|baby|you see|having|got|now|today|yesterday|tonight|morning|since|after|started|sudden\w*|severe|pain\w*|hurt\w*|floaters?|flash\w*|curtain|shadows?|detach\w*|blind\w*|emergency|urgent\w*|worse|bleed\w*|blood|discharge|drops?|stroke|fell|injur\w*)\b/.test(t);
  }

  /* ---------- 2. Medicine questions that are never answered here ---------- */
  var holdRe = new RegExp([
    "\\b(timolol|brimonidine|alphagan|combigan|latanoprost|xalatan|lumigan|bimatoprost|travatan|travoprost|cosopt|dorzolamide|brinzolamide|azopt|simbrinza|prednisolone|pred forte|durezol|vigamox|moxifloxacin|ketorolac|acular|nevanac|bromfenac|prolensa|restasis|cequa|xiidra|cyclosporine|tobradex|maxitrol|diamox|acetazolamide|atropine|pilocarpine|flomax|tamsulosin)\\b",
    "\\b(stop|stopping|stopped|quit|skip|skipping|pause|finish(ed)? early|cut (down|back)|reduce|increase)\\b.*\\b(drops?|medicines?|medications?|meds|pills?|thinners?|steroids?|antibiotics?|aspirin|eliquis|xarelto|warfarin|plavix|shield|ozempic)\\b",
    "\\b(change|changing|switch|switching|swap)\\b.*\\b(drops?|medicines?|medications?|meds|pills?)\\b", "\\b(laser|injection)\\b.*\\b(warfarin|thinners?|eliquis|xarelto|plavix|aspirin)\\b", "\\b(warfarin|thinners?|eliquis|xarelto|plavix|aspirin)\\b.*\\b(laser|injection)\\b",
    "\\b(run|running|ran|out) (out )?of (my |the |eye )*(drops?|medic\\w*|meds)\\b", "\\blost my (drops?|bottle|medic\\w*)\\b", "\\brefills?\\b", "\\bprescri(be|ption)\\b.*\\b(drops?|medic\\w*|renew\\w*)\\b",
    "\\b(ran|run|runs|running) out\\b.*\\b(day|days|weeks?|months?|said|ago|since|yesterday)\\b", "\\bdrops?\\b.*\\bfaster\\b",
    "\\b(overdose|too (many|much)|double (dose|up)|extra (dose|drops?))\\b",
    "\\b(dose|dosage|how (many|much|often|long))\\b.*\\b(drops?|medic\\w*|antibiotics?|steroids?|tylenol|advil)\\b", "\\b(drops?|medic\\w*)\\b.*\\b(how (many|often)|times (a|per) day|dosage)\\b",
    "\\b(supplements?|vitamins?|ginkgo|turmeric|fish oil|omega|herbal|herbs?|garlic pills?|cbd|thc|weed|marijuana|coconut oil|castor oil|honey|home remed\\w*|natural remed\\w*|tea bags?|breast ?milk|colloidal)\\b", "\\bran out\\b", "\\b(in|into) (my|the|a|another|her|his) bottle\\b", "\\b(not sure|don'?t know|forgot) (which|what)\\b", "\\bmix(ed|ing)?\\b", "\\b(drops?|pills?|bottle|medic\\w*)\\b.*\\b(look\\w* (different|the same)|changed)\\b", "\\b(share|sharing(?! (health|info|personal|private))|doubled|doubling|double)\\b", "\\bskip(ped|ping)?\\b.*\\b(days?|doses?)\\b", "\\b(by (accident|mistake)|accident\\w*|accidently|twice|switched|swapped|spare|someone else|(husband|wife|mom|dad|sister|brother|friend)'?s (\\w+ )?(drops?|medic\\w*))\\b", "\\bwrong (drops?|bottle|eye|medic\\w*|one|order)\\b", "\\b(expired|contaminated|touched|dropped the bottle)\\b.*\\b(drops?|bottle|tip)\\b|\\b(drops?|bottle|tip)\\b.*\\b(expired|contaminated|touched)\\b",
    "\\b(swallow\\w*|drank)\\b", "\\b(generic|substitut\\w*|instead of|switch|swap|alternative|replace)\\b.*\\b(drops?|medic\\w*|vigamox|prednisolone|steroids?)\\b",
    "\\bside ?effects?\\b", "\\ballerg\\w*\\b", "\\b(pregnan\\w*|breast ?feed\\w*|nursing)\\b", "\\b(insulin|ozempic|metformin|flomax|tamsulosin|prednisone|prednisolone|vigamox|moxifloxacin|ativan|lorazepam|cannabis|alcohol)\\b",
    "\\bmiss(ed|ing)?\\b.*\\b(days?|weeks?|all|every|several|lots?|many|most|few|two|three|\\d+)\\b", "\\b(haven'?t|have not|did ?n'?t|never|forgot to) (been )?(used?|using|take|taken|taking|start\\w*|put)\\b.*\\b(days?|weeks?|any|all|at all|start\\w*)\\b", "\\bforgot\\b.*\\b(days?|weeks?|all|start)\\b",
    "\\b(haven'?t|havent|have not|did ?n'?t|not)\\b.*\\b(drops?|medic\\w*)\\b.*\\bsince\\b", "\\bstart\\w*\\b.*\\bdrops?\\b", "\\bdrops?\\b.*\\bbefore (the |my )?surgery\\b",
    "\\b(water|soap|shampoo|makeup|dust|sand|dirt|lotion|cream|spray|sweat|hair ?spray|food|oil|something|stuff)\\b.*\\b(in|into|on) (my|the|her|his) eyes?\\b",
    "\\bi (already |just |accidentally |accidently |think i )?(lifted|bent|swam|went swimming|drove|showered|slept|sneezed|coughed|pressed|touched|took off|removed|wore|exercised|ran)\\b"
  ].join("|"));

  /* ---------- 4. Requests for a personal opinion ---------- */
  var adviceRe = /\b(should (i|we|my|he|she)|do i (need|have)|is (it|this|that) (safe|normal|ok|okay|bad|serious)|am i|can (i|my|he|she)|could i|would (i|you recommend)|is it ok|diagnos\w*|what'?s wrong|my (eyes?|vision|sight|mom|mother|dad|father|child|son|daughter|husband|wife|baby|kid)|which (lens|is better|one)|what lens|best (lens|option|choice)|right for me|good candidate|worth it|success rate|guarantee\w*|recommend|second opinion on|test results?|eye pressure)\b/;

  /* ---------- 3. Approved answers ----------
     k = words to match (phrases score double), w = weight, ok = may answer "can I / do I" wording,
     src = from the surgery sheet, v = video key, n = follow-up buttons, need = at least one of these must be present */
  var SURG = /\b(surgery|operation|op|post ?op|procedure|cataracts?|drops?|shield|after|afterwards|recover\w*|heal\w*)\b/;
  // "What is glaucoma?" may get a plain explanation. Anything about the person asking, or about treatment, may not.
  var plain = { test: function (t) {
    return t.split(" ").length <= 12 && !/\b(i|i'm|i've|my|me|mine|he|she|his|her|we|mom|mum|dad|mother|father|wife|husband|son|daughter|child|baby|should|drops?|medic\w*|pills?|stop|cost|cure|best|worse|serious|dangerous|blind|good|help|prevent|fix)\b/.test(t) &&
      (/\b(what|what's|whats|explain|tell|about|meaning|means?|define|definition|causes?|how (does|do|can))\b/.test(t) || t.split(" ").length <= 3);
  } };
  var plainNoOp = { test: function (t) { return plain.test(t) && !/\b(surger\w*|operation|op|procedure|removed?|removal)\b/.test(t); } };
  var GEN = "<small class=\"src\">This is general information, not advice about your eyes. If something feels wrong or your sight changes, call the office. If you can't reach us, see your local optometrist. In an emergency, go to the nearest emergency department.</small>";
  var QA = [
    { id: "book", q: "How do I book a visit?", ok: 1, k: ["book", "booking", "appointment", "make an appointment", "see dr", "see the doctor", "see him", "schedule", "referral", "referred", "refer", "new patient", "accepting", "walk in", "walk ins", "walk-in", "walk-ins"], n: ["noref", "bring", "where"],
      a: "Most visits need a referral. Ask your optometrist, family doctor, nurse practitioner or another specialist to send one. Our office will call you with a time. <a href=\"patients.html#visit\">How to book</a>" },
    { id: "noref", q: "Can I book without a referral?", ok: 1, w: 3, k: ["without a referral", "no referral", "need a referral", "private", "privately", "pay myself", "self pay", "self-pay", "not covered", "no msp", "out of province", "visitor", "tourist", "no coverage"], n: ["book", "cost"],
      a: "Yes, in two cases. One: MSP does not pay for the care you want, such as lens surgery to need glasses less. Two: you do not have BC health coverage (MSP). We will tell you the cost before you book." },
    { id: "hours", q: "What are your hours?", ok: 1, k: ["hours", "open", "close", "closed", "weekend", "saturday", "sunday", "holidays", "statutory", "christmas", "easter", "new year", "lunch", "what time"], n: ["where", "reach"],
      a: phone ? "Monday to Friday, 8:00 am to 4:00 pm. We close for lunch from 12:00 to 1:00 pm. We are closed on weekends. Around holidays, please call to check." :
        SOON + " We will post our hours then. Surgery patients: call the number on your instruction sheet." },
    { id: "where", q: "Where is the clinic?", ok: 1, k: ["where", "address", "location", "located", "directions", "map", "clinic", "office", "broadway", "find you"], n: ["wheresx", "hours", "reach"],
      a: phone ? "Suite 1601, 805 West Broadway, Vancouver, BC V5Z 1K1. It is at Broadway and Willow Street, one block from Vancouver General Hospital. <a href=\"https://www.google.com/maps/search/?api=1&query=805+West+Broadway+Vancouver+BC\" rel=\"noopener\">Get directions</a><br><br>Surgery is in a different building: the Eye Care Centre, 2550 Willow Street." :
        SOON + " Please check back here for the address.<br><br>Surgery is at the Eye Care Centre, Vancouver General Hospital, 2550 Willow Street. <a href=\"https://www.google.com/maps/search/?api=1&query=2550+Willow+Street+Vancouver+BC\" rel=\"noopener\">Get directions</a>" },
    { id: "wheresx", q: "Where is surgery done?", ok: 1, w: 3, k: ["where is surgery", "where is the surgery", "where is my surgery", "where do i go for surgery", "where will surgery", "surgery done", "surgery located", "surgery address", "which hospital", "vgh", "eye care centre", "eye care center", "operating room", "willow", "basement"], n: ["sxbring", "sxday", "ridehome"],
      a: "At the Eye Care Centre, Vancouver General Hospital: 2550 Willow Street, Vancouver. The operating room is on the basement level. From the main entrance, take the elevator down. <a href=\"https://www.google.com/maps/search/?api=1&query=2550+Willow+Street+Vancouver+BC\" rel=\"noopener\">Get directions</a><br><br>This is not the same address as the clinic." },
    { id: "sxtime", q: "What time is my surgery?", ok: 1, w: 3, k: ["time is my surgery", "time is surgery", "arrival time", "time do i arrive", "when is my surgery", "time should i arrive", "surgery time"], n: ["sxbring", "wheresx"],
      a: "I can't see bookings. The office calls you 1 to 2 days before surgery with your arrival time. If you have not heard from us by the day before, please call the office." },
    { id: "reach", q: "How do I reach the office?", ok: 1, k: ["phone", "call", "number", "fax", "email", "contact", "reach", "talk to", "person", "human", "staff", "someone", "speak to"], n: ["hours", "where"],
      a: (phone ? "Phone: <a href=\"tel:" + phone.replace(/[^0-9+]/g, "") + "\">" + phone + "</a>. " + (C.fax ? "Fax: " + C.fax + ". " : "") : "Our new phone and fax numbers will be announced soon. Surgery patients: call the number on your instruction sheet. ") + "Email: <a href=\"mailto:" + email + "\">" + email + "</a>. Email is for general questions only. Please don't email health details or anything urgent." },
    { id: "bring", q: "What should I bring to a visit?", ok: 1, w: 2, k: ["bring", "prepare", "services card", "care card"], n: ["long", "where"],
      a: "Please bring your BC Services Card, your glasses, a list of your medicines and eye drops, and sunglasses. Arrange a ride home too. The drops we use to check your eyes blur your sight for a few hours." },
    { id: "long", q: "How long is a visit?", ok: 1, k: ["how long is the appointment", "how long is my appointment", "how long is my visit", "how long is the first", "how long will i be", "how long should i plan", "how long are appointments", "how long is a visit", "how long is the visit", "how long is an appointment", "how long will the appointment", "how long does the appointment", "how long does the visit", "how long does a visit", "how long do appointments", "dilate", "dilated", "dilation", "first visit"], w: 8, n: ["bring", "where"],
      a: "Plan for one to two hours for your first visit, because it includes eye tests. The drops blur your sight for a few hours, so please arrange a ride home." },
    { id: "parking", q: "Where do I park?", ok: 1, w: 9, k: ["park", "parking", "parkade", "where do i park"], n: ["where", "wheresx"],
      a: (phone ? "<strong>Clinic visits:</strong> there is underground parking at 805 West Broadway. The entrance is off Willow Street, between Broadway and West 8th Avenue. There is also street parking beside and behind the building.<br><br>" : "<strong>Clinic visits:</strong> " + SOON + " We will post parking details then.<br><br>") + "<strong>Surgery days:</strong> parking near the Eye Care Centre is limited, so please arrive early. There are a few spots beside the operating room, and parkades nearby off Willow Street. You can't drive yourself home after surgery, so getting dropped off or taking a taxi or rideshare is often easier.<br><br>Please check the posted signs for rates and hours." },
    { id: "transit", q: "Can I take transit?", ok: 1, w: 9, k: ["bus", "buses", "transit", "skytrain", "sky train", "canada line", "taxi to", "uber to"], n: ["where", "parking"],
      a: phone ? "Yes. The 99 and 9 buses run along Broadway. The closest SkyTrain station is Broadway-City Hall on the Canada Line, then take a bus west or walk. Plan your trip at <a href=\"https://www.translink.ca\" rel=\"noopener\">translink.ca</a>." :
        SOON + " We will post transit details then.<br><br>Surgery is at the Eye Care Centre, 2550 Willow Street. The 99 and 9 buses run nearby along Broadway. You will need a ride home after surgery. Plan your trip at <a href=\"https://www.translink.ca\" rel=\"noopener\">translink.ca</a>." },
    { id: "access", q: "Is the clinic accessible?", ok: 1, w: 6, k: ["wheelchair", "walker", "elevator", "elevators", "ramp", "accessible", "stairs", "scooter", "mobility", "what floor", "which floor"], n: ["parking", "where"],
      a: phone ? "The clinic is in Suite 1601, and you reach it by elevator. If you use a wheelchair or walker, or need extra help, please tell the office before your visit so we can be ready for you." :
        SOON + " If you use a wheelchair or walker, or need extra help, please tell the office before your visit so we can be ready for you." },
    { id: "washroom", q: "Is there a washroom?", ok: 1, w: 9, k: ["washroom", "washrooms", "bathroom", "restroom", "toilet"], need: /\b(is|are|where|there|have|washrooms?)\b/, n: ["access", "parking"],
      a: phone ? "Yes. There are washrooms on the same floor as the clinic." :
        SOON + " We will post details like washrooms then." },
    { id: "company", q: "Can someone come with me?", ok: 1, w: 6, k: ["wife come", "husband come", "daughter come", "son come", "friend come", "family come", "bring someone", "bring my wife", "bring my husband", "bring my daughter", "bring my son", "bring a friend", "bring my mom", "bring my dad", "bring my mother", "bring my father", "come with me", "come in with me", "come with him", "come with her", "someone with me", "bring a family"], n: ["bring", "parking"],
      a: "Yes. It helps to have someone with you, because the drops we use blur your sight for a few hours and you should not drive home." },
    { id: "examdrive", q: "Can I drive after an eye exam?", ok: 1, w: 9, k: ["drive to my appointment", "drive to the appointment", "drive to my visit", "drive to the clinic", "drive after my appointment", "drive after the appointment", "drive after my visit", "drive after my eye exam", "drive after an eye exam", "drive after the exam", "drive home after my appointment"], n: ["parking", "transit"],
      a: "Please plan not to drive home. The drops we use to check your eyes blur your sight for a few hours. Bring sunglasses, and arrange a ride." },
    { id: "waitlist", q: "How long is the wait for an appointment?", ok: 1, w: 7, k: ["wait list", "waitlist", "waiting list", "wait time", "wait times", "how long until i get", "how long to get", "how soon can i get an", "how soon can i get in", "how soon can i be seen", "how long to see", "how long is the wait", "when will you call", "when will someone call", "get my referral", "got my referral", "receive my referral", "received my referral"], n: ["book", "reach"],
      a: "I can't see bookings or referrals. Wait times change, and urgent problems are seen first. Our office calls you once your referral is reviewed. If you have not heard from us, please call the office, or ask the clinic that referred you to check that it was sent." },
    { id: "late", q: "What if I'm late or miss my visit?", ok: 1, w: 8, k: ["i am late", "i'm late", "im late", "running late", "be late", "miss my appointment", "missed my appointment", "miss my visit", "missed my visit"], n: ["reach", "change"],
      a: "Please call the office as soon as you can. If you are running late, that's OK. There is no fee for being late. If you miss your visit, or cancel less than 24 hours before it, there is a $100 fee, because another patient could have had that spot. If it is a visit after surgery, please don't skip it: call right away to rebook." },
    { id: "wifi", q: "Is there wifi?", ok: 1, w: 9, k: ["wifi", "wi fi", "internet"], need: /\b(wifi|wi fi|internet)\b(?!.*\b(drops?|said|says|read|bought)\b)/, n: ["long", "washroom"],
      a: "No, the clinic does not have wifi for patients." },
    { id: "children", q: "Do you see children?", ok: 1, w: 9, k: ["see children", "see kids", "see babies", "treat children", "treat kids", "pediatric", "paediatric", "pediatrics", "children's eye", "accept children", "take children"], n: ["treat", "reach"],
      a: "No. Dr. Talany does not see children as patients. Please ask your child's family doctor, pediatrician or optometrist for a referral to a children's eye doctor. If something is wrong with a child's eye, don't wait: go to the nearest emergency department." },
    { id: "icbc", q: "Do you fill out ICBC forms?", ok: 1, w: 9, k: ["icbc", "driver's licence form", "drivers licence form", "driver's medical", "vision form"], n: ["cost", "reach"],
      a: "Yes. Dr. Talany completes ICBC forms for a fee. Please ask the office about the fee and bring the form to your visit. " + callUs },
    { id: "reports", q: "Do you send a report to my doctor?", ok: 1, w: 9, k: ["report to my", "reports to my", "send the report", "send a report", "copy of the report", "results to my", "send my results", "let my doctor know", "tell my doctor"], n: ["reach", "gp"],
      a: "Yes. Dr. Talany sends a report to the doctor who referred you and to your family doctor." },
    { id: "newglasses", q: "Do you do exams for glasses?", ok: 1, w: 6, k: ["sell glasses", "buy glasses", "exam for glasses", "exams for glasses", "glasses exam", "glasses prescription", "routine eye exam", "regular eye exam", "sight test"], n: ["book", "treat"],
      a: "For a routine eye exam or new glasses, please see an optometrist. Dr. Talany is an eye surgeon who sees people with eye diseases and people who may need surgery. Your optometrist can refer you if needed." },
    { id: "lost", q: "I lost my instructions", ok: 1, w: 8, k: ["lost my instructions", "lost my instruction", "lost the instructions", "lost them", "lost my sheet", "lost my sheet of", "another copy", "send me the instructions", "instructions again"], n: ["reach", "sxbring"],
      a: "Please call the office and they will get you another copy. Please don't guess at your drop schedule or your surgery instructions." },
    { id: "contactsvisit", q: "Can I wear contact lenses to my visit?", ok: 1, w: 9, k: ["contact lenses to the appointment", "contact lenses to my appointment", "contact lenses to my visit", "contacts to the appointment", "contacts to my appointment", "contacts to my visit", "contact lenses before my appointment"], n: ["bring"],
      a: "Please ask the office when they call with your time. For some tests, you need to stop wearing contact lenses for a while first. Bring your glasses with you." },
    { id: "treat", q: "What care do you offer?", ok: 1, k: ["treat", "offer", "services", "what do you do", "help with", "conditions"], n: ["cataract", "rle", "cornea"],
      a: "Tap one to read more:<br><a href=\"cataract-surgery.html\">Cataract surgery</a><br><a href=\"lens-surgery.html\">Refractive lens exchange</a><br><a href=\"cornea.html\">The cornea</a><br><a href=\"laser.html\">Laser treatment</a><br><a href=\"general-eye-care.html\">General eye care</a><br><a href=\"patient-education.html\">All patient guides</a>" },
    { id: "cost", q: "Does MSP pay for cataract surgery?", ok: 1, k: ["msp", "covered", "cover", "cost", "costs", "price", "fee", "fees", "pay", "how much is", "how much does", "insurance"], n: ["lenses", "cataract"],
      a: "Yes. MSP pays for the surgery and for the standard lens that MSP offers. Some lenses and tests cost extra. We explain the choices and the cost first, and you can always pick the standard lens. I can't quote prices here. You can pay by debit, credit card or cash." },
    { id: "cataract", q: "What is cataract surgery?", ok: 0, w: .5, v: "cataract", k: ["cataract", "cataracts", "cloudy lens", "cataract surgery"], n: ["sxday", "lenses", "risks"],
      a: "A cataract is a cloudy lens inside the eye. In surgery, the cloudy lens comes out and a clear, artificial lens goes in. <a href=\"cataract-surgery.html\">Read about cataract surgery</a>" },
    { id: "risks", q: "What are the risks of surgery?", ok: 1, w: 3, k: ["risk", "risks", "complication", "complications", "go wrong", "dangerous"], n: ["cataract", "book"],
      a: "All surgery has risks. Most cataract surgery goes well, but problems can happen. They include infection, bleeding, swelling, high eye pressure and a torn retina. Some people need more surgery, and in rare cases people lose sight. Dr. Talany goes over the risks for your own eye before you decide. <a href=\"cataract-surgery.html\">Read more</a>" },
    { id: "lenses", q: "What lens choices are there?", ok: 0, w: 2, v: "lenses", k: ["lens options", "lens choices", "types of lens", "types of lenses", "lenses", "monofocal", "multifocal", "edof", "toric", "light adjustable", "iol"], n: ["cost", "cataract"],
      a: "Lenses differ in which distances they make clear: far, middle or near. A standard lens is clear at one distance, so most people still wear glasses for some things. Others cover more than one distance, but can cause more glare or halos at night. No lens is best for everyone. Dr. Talany goes over what suits your eyes at your visit." },
    { id: "sxbring", q: "What do I bring on surgery day?", ok: 1, w: 3, src: 1, v: "surgeryday", k: ["bring to surgery", "bring on surgery day", "bring for surgery", "bring to my surgery", "wear to surgery", "wear on surgery", "wear for surgery", "makeup for surgery", "day of surgery", "surgery day"], n: ["sxday", "food", "ridehome"],
      a: "<strong>Bring:</strong> photo ID, your BC Services Card, an up-to-date list of your medicines and eye drops, and sunglasses. Bring an interpreter if you need one.<br><br><strong>Wear:</strong> a short-sleeved shirt, warm comfortable clothes and low, non-slip shoes. Keep your hearing aids, dentures and glasses.<br><br><strong>Leave at home:</strong> contact lenses, makeup, false eyelashes, nail polish, perfume, jewelry and valuables." },
    { id: "sxday", q: "What happens on the day of surgery?", ok: 1, w: 3, src: 1, v: "surgeryday", k: ["what happens during", "happens on the day", "how long is surgery", "how long is the surgery", "how long does surgery", "how long does the surgery", "how long does cataract", "how long is cataract", "how long will surgery", "awake", "am i asleep", "be asleep", "put to sleep", "blink", "move my eye", "go home the same day", "what to expect"], n: ["hurt", "sxbring", "ridehome"],
      a: "The surgery itself usually takes about 10 to 15 minutes. Plan to be at the hospital for 2 to 3 hours. You are awake, and drops numb your eye. A small device holds your eyelids open, so you don't need to worry about blinking. You look at a bright light and breathe slowly. Most people go home the same day." },
    { id: "hurt", q: "Will the surgery hurt?", ok: 1, w: 3, src: 1, v: "surgeryday", k: ["zwillhurtz", "nervous", "anxious", "scared", "afraid", "claustrophobic"], n: ["sxday", "ridehome"],
      a: "Drops numb your eye before surgery starts. You may feel light pressure. If anything is uncomfortable, tell Dr. Talany right away. It is normal to be nervous. If you are very anxious, or can't lie flat for 15 to 20 minutes, call the office before your surgery so we can plan for it." },
    { id: "food", q: "Can I eat before surgery?", ok: 1, w: 7, k: ["eat before", "i ate", "eaten", "had breakfast", "drink water before", "food before", "drink before", "fasting", "fast before", "empty stomach", "breakfast", "eat on the day", "coffee before", "eat the morning"], n: ["sxbring", "ridehome"],
      a: "It depends on the kind of sedation you are having, so I can't tell you here. Getting it wrong can cancel your surgery or make it unsafe. Follow your written instructions. If you are not sure, call the office before the day of surgery." },
    { id: "thin", q: "Do I stop my blood thinners?", ok: 1, w: 4, hold: 1, src: 1, k: ["blood thinner", "blood thinners", "aspirin", "eliquis", "xarelto", "warfarin", "plavix", "usual medicine", "usual medications", "regular medications", "regular medicines", "regular pills", "blood pressure pills", "blood pressure medicine", "my pills"], n: ["food", "sxbring"],
      a: "Don't stop blood thinners or any of your usual medicines on your own. Dr. Talany's standard instruction is to keep taking them, including on the day of surgery. If another doctor told you something different, call the office before your surgery." },
    { id: "ridehome", q: "Do I need a ride home from surgery?", ok: 1, w: 3, src: 1, k: ["ride home", "pick me up", "take me home", "drive home", "drive myself", "taxi", "uber", "escort", "get home"], n: ["driving", "sxbring"],
      a: "Yes. Please arrange for someone to take you home. You should not drive yourself home. If you are having IV sedation, a responsible adult must go home with you from the Eye Care Centre. A driving service that provides an escort is also fine." },
    { id: "dropsin", q: "Tips for putting in eye drops", ok: 1, w: 3, src: 1, v: "drops", k: ["put my eye drops in", "put my drops in", "put the eye drops in", "put in drops", "put in my drops", "put in eye drops", "put drops in", "put eye drops", "putting in", "insert drops", "use eye drops", "use the drops", "use my drops", "eye drop technique", "eye drops technique", "how to use drops", "apply drops", "drops tips", "tips for drops", "tips", "trouble with drops", "drops are hard", "instill", "drop technique", "get the drops in", "get drops in"], n: ["unsure", "wait", "missed"],
      a: "<ol><li>Wash your hands with soap and water.</li><li>Shake the bottle. Take off the cap and set it on a clean tissue.</li><li>Tilt your head back and look at one spot on the ceiling.</li><li>Gently pull down your lower lid to make a small pocket.</li><li>Squeeze one drop into the pocket. Don't let the tip touch your eye, lid or fingers.</li><li>Close your eye gently. Press lightly on the inner corner, beside your nose, for 30 to 60 seconds. Don't press on the eye itself.</li><li>Dab away extra with a clean tissue. Don't rub.</li></ol>Using more than one kind? Wait at least 5 minutes between them. If it is still hard, ask someone to help you, or call the office." },
    { id: "unsure", q: "I'm not sure the drop went in", ok: 1, w: 4, src: 1, v: "drops", k: ["not sure", "unsure", "went in", "go in", "got in", "missed my eye", "missed the eye", "ran down", "rolled down", "fell out", "drop missed", "didn't go in", "on my cheek"], need: /\b(drops?|(it|they) (went|got) in|missed (my|the) eye)\b/, n: ["dropsin", "missed"],
      a: "Go ahead and try again. If you're not sure the drop went in, it is better to put in a second drop than to get none." },
    { id: "missed", q: "I missed a dose of my drops", ok: 1, w: 3, src: 1, v: "drops", k: ["missed my eye drop", "missed a drop", "missed a dose", "missed my drop", "missed my drops", "missed drops", "missed one", "miss a dose", "miss a drop", "forgot", "forget", "forgotten", "missed"], need: /\b(drops?|dose)\b/, n: ["unsure", "dropsin"],
      a: "If you miss one dose, put the drop in as soon as you remember. Then space out the rest of the day's doses so you still get the number on your schedule. The exact times don't matter. What matters is getting all of your doses for the day. If you missed a whole day, just go back to your normal schedule the next day.<br><br><strong>Keep going with your drops, and call the office " + officeNo + ".</strong>" },
    { id: "wait", q: "How long between different drops?", ok: 1, w: 4, src: 1, v: "drops", k: ["between drops", "between different drops", "between the drops", "between eye drops", "wait between", "minutes between", "minutes apart", "how far apart", "how long between", "order of", "what order", "which drop first", "which first", "order do"], need: /\b(drops?|order|between)\b/, n: ["dropsin", "regdrops"],
      a: "Wait at least 5 minutes between different drops. The order doesn't matter. How many times a day to use each one is on your own drop schedule." },
    { id: "regdrops", q: "Do I keep using my glaucoma drops?", ok: 1, w: 4, hold: 1, src: 1, k: ["glaucoma drop", "glaucoma drops", "dry eye drops", "regular drops", "regular eye drops", "usual drops", "usual eye drops", "other drops", "old drops", "my drops from before", "artificial tears", "lumigan", "latanoprost", "xalatan", "cosopt", "timolol"], n: ["wait", "dropsin"],
      a: "Yes. Any drops you were using before surgery stay the same before, during and after surgery, including glaucoma and dry eye drops. The only new drops to start are the ones Dr. Talany prescribed for your surgery. Wait at least 5 minutes between different drops." },
    { id: "shield", q: "When do I wear the eye shield?", ok: 1, w: 3, src: 1, v: "aftercare", k: ["shield", "eye patch", "patch", "cover my eye"], n: ["avoid", "dropsin"],
      a: "Wear the shield for the first 24 hours after surgery. You can take it off for a moment to put in your drops. After that, wear it only while you sleep for the first week." },
    { id: "tape", q: "What tape do I use for the eye shield?", ok: 1, w: 5, src: 1, v: "aftercare", k: ["tape", "what tape", "shield tape", "tape for the shield"], n: ["shield", "avoid"],
      a: "Any tape works, as long as it sticks well and holds the shield in place. You can buy tape at any pharmacy." },
    { id: "avoid", q: "What should I avoid after surgery?", ok: 1, w: 3, src: 1, v: "aftercare", need: SURG, k: ["avoid", "shower", "wash my face", "wash my hair", "bath", "makeup", "make-up", "mascara", "exercise", "gym", "workout", "lift", "lifting", "bend", "bending", "run", "bike", "yoga", "golf", "swim", "swimming", "hot tub", "pool", "contact lens", "contact lenses", "contacts", "rub my eye", "sex", "garden", "gardening", "mow", "lawn", "sauna", "steam", "tie my shoes", "groceries", "vacuum", "not allowed", "restrictions", "activities", "do after surgery", "care after", "aftercare"], n: ["screens", "driving", "work"],
      a: "<strong>For 1 week:</strong> keep water out of your eye, and wear goggles in the shower. No eye makeup. No heavy lifting (over 30 pounds), hard exercise, long bending or straining. Avoid running, biking and anything where you could fall.<br><br>The main reason to limit exercise is to avoid a fall or a hit to the eye, such as from a ball or an elbow, while you get used to your new vision.<br><br><strong>For 2 weeks:</strong> no swimming or hot tubs. Don't rub or press your eye. Stay away from smoke, dust and strong wind. No contact lens in the eye that had surgery." },
    { id: "screens", q: "Can I watch TV or read after surgery?", ok: 1, w: 4, src: 1, v: "aftercare", k: ["tv", "television", "my phone", "screen", "screens", "computer", "read", "reading", "ipad", "walk", "walking"], need: SURG, n: ["avoid", "driving"],
      a: "Yes. Reading, TV, your phone and gentle walks are fine. Rest for the remainder of surgery day, and take breaks if your eyes feel tired." },
    { id: "driving", q: "When can I drive after surgery?", ok: 1, w: 4, src: 1, v: "aftercare", k: ["drive", "driving", "car"], need: SURG, n: ["work", "avoid"],
      a: "Don't drive until Dr. Talany tells you it is safe. Many people drive again within a few days, but it varies. Ask at your visit the day after surgery." },
    { id: "work", q: "When can I go back to work?", ok: 1, w: 4, src: 1, v: "aftercare", k: ["back to work", "return to work", "go to work", "time off", "off work", "sick note"], n: ["avoid", "driving"],
      a: "Most people go back within a few days to a week. It depends on your job. If your work is physical or dusty, ask Dr. Talany at your follow-up visit." },
    { id: "fly", q: "Can I fly or travel after surgery?", ok: 1, w: 4, k: ["fly", "flying", "flight", "plane", "travel", "trip", "vacation", "go on holiday"], n: ["followup"],
      a: "Please ask the office before you book. You need to be in town for your visits after surgery, and some eye operations make flying unsafe." },
    { id: "followup", q: "When are my visits after surgery?", ok: 1, w: 3, src: 1, k: ["follow up", "follow-up", "followup", "check up", "checkup", "visits after", "appointments after", "post op visit", "post-op visit", "post op appointment", "go the day after", "visit the day after"], n: ["where", "driving"],
      a: "There are usually three: the day after surgery, about 1 week after, and about 1 month after. They are at the clinic, not the hospital. Bring all your drops with you, or a photo of them, so Dr. Talany can go over which ones to use and how. Please go to every visit, even if your eye feels fine." },
    { id: "glasses", q: "When can I get new glasses?", ok: 1, w: 3, src: 1, v: "aftercare", k: ["new glasses", "my glasses", "old glasses", "wear glasses", "need glasses", "reading glasses", "new prescription", "optometrist after"], need: SURG, n: ["lenses", "improve"],
      a: "Wait at least 6 weeks after surgery before you see your optometrist for prescription glasses. If both eyes are being done, wait until 6 weeks after the second one. If reading is hard before then, you can buy an inexpensive pair of reading glasses at a pharmacy or other shop right away, including between your two surgeries. Until then you can wear your current glasses, but they may not be clear for the eye that had surgery. Many people still need glasses for some things." },
    { id: "improve", q: "When will my vision improve?", ok: 1, w: 3, src: 1, v: "aftercare", k: ["vision improve", "see better", "recovery", "recover", "how long to heal", "healing time", "settle", "see clearly"], n: ["glasses", "avoid"],
      a: "Many people see better within a few days, but the eye can take a few weeks to heal and settle. Everyone is different. <strong>If your vision gets worse at any point, call the office right away.</strong>" },
    /* What a condition is: general facts approved by Dr. Talany, 15 Dec 2026 */
    { id: "c_cat", q: "What is a cataract?", ok: 0, w: 5, about: 1, need: plainNoOp, more: "https://www.aao.org/eye-health/diseases/what-are-cataracts", k: ["cataract", "cataracts"], n: ["cataract", "book"],
      a: "A cataract is a cloudy lens inside the eye. The lens is clear when we are young and slowly turns cloudy with age. Sight can get dim or hazy, colours can fade, and lights can glare. Not every cataract needs surgery. It depends on how much it gets in the way of daily life." },
    { id: "c_glaucoma", q: "What is glaucoma?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/what-is-glaucoma", k: ["glaucoma"], n: ["general", "book"],
      a: "Glaucoma is damage to the nerve that carries sight from the eye to the brain. It is often linked to high pressure in the eye, but it can happen with normal pressure too. Most people notice nothing early on, so it is found with an eye exam. Sight that is lost does not come back. Drops, laser or surgery can lower the pressure to help protect the sight that is left." },
    { id: "c_dryeye", q: "What is dry eye?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/what-is-dry-eye", k: ["dry eye", "dry eyes", "dry eye disease"], n: ["cornea", "book"],
      a: "Dry eye means the eye does not make enough tears, or the tears dry up too fast. It is very common. Age, screens, dry air, contact lenses and some medicines can play a part. There are many kinds of care, and the right one depends on the cause." },
    { id: "c_bleph", q: "What is blepharitis?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/what-is-blepharitis", k: ["blepharitis"], n: ["general", "book"],
      a: "Blepharitis is irritation along the edges of the eyelids, often where the oil glands are blocked. It is common and can come and go for years. It often happens together with dry eye. Keeping the lids clean is a usual part of care." },
    { id: "c_stye", q: "What is a stye or chalazion?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/what-are-chalazia-styes", k: ["stye", "styes", "chalazion", "chalazia"], n: ["general", "book"],
      a: "Both are lumps on the eyelid. A stye is a small, tender, infected bump near the lashes. A chalazion is a blocked oil gland and is often not tender. Many go away on their own. A chalazion that stays can be drained in the office." },
    { id: "c_amd", q: "What is macular degeneration (AMD)?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/amd-macular-degeneration", k: ["macular degeneration", "amd", "macula"], n: ["general", "book"],
      a: "AMD affects the macula, the part at the back of the eye that gives sharp, straight-ahead sight. It is more common with age and in people who smoke. There is a dry type, which is more common and usually slow, and a wet type, which can move fast and needs care quickly. Retina doctors give the treatment for wet AMD." },
    { id: "c_diab", q: "How does diabetes affect the eyes?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/what-is-diabetic-retinopathy", k: ["diabetes", "diabetic", "diabetic retinopathy", "retinopathy"], n: ["general", "book"],
      a: "High blood sugar can harm the small blood vessels at the back of the eye. This is called diabetic retinopathy. It may cause no signs at first, which is why people with diabetes need regular eye checks, even when they see well. If care is needed at the back of the eye, Dr. Talany sends you to a retina doctor." },
    { id: "c_fuchs", q: "What is Fuchs dystrophy?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/what-is-fuchs-dystrophy", k: ["fuchs", "fuchs dystrophy", "fuchs'"], n: ["cornea", "book"],
      a: "The cornea is the clear window at the front of the eye. In Fuchs dystrophy, the cells that keep it clear slowly wear out, so it can swell and turn cloudy. It often runs in families. Sight is often worse in the morning. Some people never need surgery and some later need a cornea transplant. Dr. Talany monitors and manages it." },
    { id: "c_kc", q: "What is keratoconus?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/what-is-keratoconus", k: ["keratoconus", "cross linking", "crosslinking"], n: ["cornea", "book"],
      a: "In keratoconus, the cornea gets thinner and bulges into a cone shape, which bends light unevenly. It often starts in the teens or twenties. Rubbing the eyes is linked to it. Care can be glasses, special contact lenses, or a treatment called cross-linking that makes the cornea stiffer to help stop it getting worse." },
    { id: "c_pteryg", q: "What is a pterygium?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/pinguecula-pterygium", k: ["pterygium", "pterygia"], n: ["cornea", "book"],
      a: "A pterygium is a growth that spreads from the white of the eye onto the cornea. It is not cancer. Sun, wind and dust play a part. Many only need to be watched. Some are removed if they affect sight or keep causing trouble, and they can grow back." },
    { id: "c_uveitis", q: "What is uveitis?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/what-is-uveitis", k: ["uveitis", "iritis"], n: ["general", "book"],
      a: "Uveitis is inflammation inside the eye. It can have many causes, including other health conditions, and sometimes no cause is found. It needs care from an eye doctor quickly, because it can harm sight." },
    { id: "c_astig", q: "What is astigmatism?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/astigmatism", k: ["astigmatism"], n: ["lenses", "book"],
      a: "Astigmatism means the eye has an irregular shape. Instead of being evenly round, it is curved more like a football. This can make sight less sharp. It is very common and is not a disease. Glasses, contact lenses or some kinds of lens implants can correct it." },
    { id: "c_presby", q: "What is presbyopia?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/what-is-presbyopia", k: ["presbyopia", "reading glasses"], n: ["rle", "book"],
      a: "As we age, usually after 40, the lens inside the eye gets stiffer and can't change shape as easily. That makes it harder to read and see up close. It is normal, and it is why many people start to need reading glasses." },
    { id: "c_pco", q: "What is the haze that can come after cataract surgery?", ok: 0, w: 5, about: 1, need: plain, more: "https://www.aao.org/eye-health/diseases/what-is-posterior-capsulotomy", k: ["yag", "secondary cataract", "posterior capsule", "posterior capsular", "haze after cataract", "capsulotomy"], n: ["laser", "book"],
      a: "Months or years after cataract surgery, the thin skin behind the new lens can turn cloudy. It is common and it is not the cataract coming back. A short laser treatment in the office, called YAG, can clear it." },
    { id: "c_erm", q: "What is an epiretinal membrane?", ok: 0, w: 5, about: 1, need: plain, more: "", k: ["epiretinal membrane", "epiretinal", "macular pucker"], n: ["general", "book"],
      a: "This is a thin layer of scar-like tissue on the surface of the retina, at the back of the eye. Many are mild and only need to be watched. If it pulls on the retina and affects sight, a retina doctor may talk about surgery." },
    { id: "rle", q: "Lens surgery to need glasses less", ok: 1, w: 3, v: "lenses", k: ["lens exchange", "lens surgery", "glasses less", "no glasses", "without glasses", "refractive", "rle", "get rid of glasses", "get rid of my glasses", "lasik", "laser eye surgery", "prk"], n: ["noref", "lenses"],
      a: "Dr. Talany does lens surgery for people who want to need glasses less. It is not the same as LASIK. MSP does not pay for it, and you do not need a referral. <a href=\"lens-surgery.html\">Read about lens surgery</a>" },
    { id: "cornea", q: "Cornea care", ok: 0, w: 2, v: "cornea", k: ["cornea", "keratoconus", "fuchs", "dry eye", "dry eyes", "pterygium", "pterygia", "cross linking", "crosslinking", "cornea transplant", "corneal transplant"], n: ["book"],
      a: "The cornea is the clear window at the front of the eye. Dr. Talany has extra training in it. He treats cornea problems, does cross-linking for keratoconus, and removes pterygia (growths on the eye). If you need a cornea transplant, he will send you to a surgeon who does it. <a href=\"cornea.html\">Read about cornea care</a>" },
    { id: "laser", q: "Laser in the office", ok: 0, v: "laser", k: ["laser", "yag", "slt", "iridotomy"], n: ["book"],
      a: "Some eye problems are treated with a short laser treatment in the office. <a href=\"laser.html\">Read about laser care</a>" },
    { id: "general", q: "Glaucoma, diabetes and other eye care", ok: 0, w: 2, k: ["glaucoma", "diabetes", "diabetic", "eyelid", "stye", "second opinion", "uveitis", "macular"], n: ["book"],
      a: "Dr. Talany checks and treats many eye problems. <a href=\"general-eye-care.html\">Read about general eye care</a>" },
    { id: "lang", q: "Which languages do you speak?", ok: 1, w: 2, k: ["language", "languages", "french", "arabic", "francais", "français", "translator", "interpreter"], n: ["book"],
      a: "Dr. Talany speaks English, French and Arabic. If you need another language, please bring an interpreter." },
    { id: "gp", q: "I am a doctor. How do I refer?", ok: 1, w: 3, k: ["i am a doctor", "i'm a doctor", "i am an optometrist", "i'm an optometrist", "optometrist here", "refer a patient", "referring", "send a patient", "my patient", "urgent referral"], n: ["reach"],
      a: phone ? "Thank you. Please send a referral" + (C.fax ? " by fax to " + C.fax : "") + " with the reason, how soon the patient should be seen, vision, eye pressures, scans and a list of medicines. For urgent cases, please call; don't rely on fax. <a href=\"patients.html#visit\">Referral details</a>" :
        "Thank you. Our fax number for referrals will be announced soon. A referral should include the reason, how soon the patient should be seen, vision, eye pressures, scans and a list of medicines. For urgent cases, please send the patient to the nearest emergency department. <a href=\"patients.html#visit\">Referral details</a>" },
    { id: "who", q: "Who is Dr. Talany?", ok: 1, k: ["who is", "who is the doctor", "who is the surgeon", "doctors name", "doctor's name", "who will do my surgery", "who does the surgery", "about dr", "training", "trained", "experience", "background", "qualified", "qualifications", "frcsc", "school"], n: ["treat", "lang"],
      a: "Dr. Talany is an ophthalmologist certified by the Royal College (FRCSC). He works at Vancouver General Hospital and teaches at UBC. <a href=\"about.html\">Read more</a>" },
    { id: "change", q: "Change or cancel a booking", ok: 1, w: 3, k: ["cancel", "reschedule", "change my appointment", "change my surgery", "move my", "postpone", "test results", "my results", "form"], n: ["reach", "hours"],
      a: "I can't see bookings or files. " + callUs + " If you cancel a visit less than 24 hours before it, there is a $100 fee. If you cancel surgery less than 48 hours before it, there is a $200 fee. Please give us as much notice as you can, so we can offer the spot to someone else." },
    { id: "records", q: "How do I get a copy of my records?", ok: 1, w: 6, k: ["my records", "copy of records", "my file", "my chart", "medical records"], n: ["change", "reports"],
      a: phone ? "Please call the office" + (phone ? " " + officeNo : "") + "." :
        callUs },
    { id: "animals", q: "Can I bring my service animal?", ok: 1, w: 9, k: ["service animal", "service dog", "guide dog", "support dog", "support animal", "seeing eye dog"], n: ["access", "reach"],
      a: phone ? "Please call the office" + (phone ? " " + officeNo : "") + " before your visit to check." :
        "Please check with the office before your visit. " + callUs },
    { id: "payhow", q: "How can I pay?", ok: 1, w: 5, k: ["credit card", "visa", "mastercard", "debit", "cash", "cheque", "cheques", "payment methods", "how do i pay", "how can i pay"], n: ["cost", "missfee"],
      a: "We take debit, credit card or cash. We don't accept cheques." },
    { id: "missfee", q: "Is there a fee if I miss a visit?", ok: 1, w: 9, k: ["no show", "no-show", "missed appointment fee", "cancellation fee", "cancel fee", "fee for missing", "charge for missing", "fee if i cancel", "fee if i miss"], n: ["change", "late"],
      a: "Yes. There is a $100 fee if you miss your visit, or cancel less than 24 hours before it. There is a $200 fee if you cancel surgery less than 48 hours before it. Another patient could have had that spot. There is no fee for being late. If you can't come, please call the office as early as you can." },
    { id: "remote", q: "Do you do phone or video visits?", ok: 1, w: 9, k: ["video visit", "video visits", "video appointment", "video call", "virtual visit", "virtual appointment", "phone visit", "phone appointment", "telephone appointment", "telehealth"], n: ["book", "reach"],
      a: "Yes, for some patients. They are usually for routine follow-up visits. Your first visit is in person. Please ask the office if your next visit can be by phone or video." },
    { id: "forms", q: "Do you fill out work or insurance forms?", ok: 1, w: 9, k: ["disability form", "disability forms", "insurance form", "insurance forms", "work form", "work forms", "work note", "sick note", "doctors note", "doctor's note", "tax credit"], n: ["icbc", "reach"],
      a: "Yes. Dr. Talany fills out work, insurance and disability forms. There is a fee, which depends on the form and how long it is. Please ask the office." },
    { id: "tests", q: "What tests will I have at my first visit?", ok: 1, w: 6, k: ["what tests", "which tests", "tests at my first", "tests at the first", "first visit tests"], n: ["long", "bring", "examdrive"],
      a: "It depends on why you are coming. Dr. Talany usually looks at all parts of the eye, from front to back. We may also take scans or pictures of your eyes." },
    { id: "secondeye", q: "How long between my two eyes?", ok: 1, w: 7, k: ["second eye", "other eye done", "both eyes done", "between eyes", "between the two eyes", "between surgeries"], n: ["sxwait", "glasses"],
      a: "It is usually 1 to 2 months between the first eye and the second eye. Dr. Talany will go over the timing with you." },
    { id: "sxwait", q: "How long until I can have surgery?", ok: 1, w: 7, k: ["wait for surgery", "wait until surgery", "how soon can i have surgery", "how soon can surgery"], n: ["sxtime", "secondeye"],
      a: "It varies, and it depends on the patient. You can ask the office after your consultation." },
    { id: "ownoptom", q: "Can my optometrist check me after surgery?", ok: 1, w: 7, k: ["my optometrist after surgery", "my own optometrist"], n: ["followup", "glasses"],
      a: "Dr. Talany usually checks your eyes himself after surgery. You are welcome to see your optometrist too, but please keep your visits with Dr. Talany." },
    { id: "famwait", q: "Can my family wait at the hospital?", ok: 1, w: 7, k: ["wait at the hospital", "wait during surgery", "family wait"], n: ["ridehome", "wheresx"],
      a: "Yes. Your family can wait at the hospital on the day of your surgery." },
    { id: "sxmeds", q: "Do I take my usual medicines on surgery day?", ok: 1, w: 7, k: ["medicines on surgery day", "pills on surgery day", "medication on surgery day"], n: ["thin", "regdrops", "food"],
      a: "Usually nothing changes. Take your usual medicines on the day of surgery, and don't stop your blood thinners. If you take insulin or pills for diabetes, or another doctor told you something different, please call the office before surgery day." },
    { id: "scent", q: "Is the clinic scent-free?", ok: 1, w: 9, k: ["scent free", "scent-free", "perfume", "cologne", "fragrance"], n: ["bring", "access"],
      a: "Yes, the clinic is scent-free. Please don't wear perfume, cologne or other strong scents to your visit." },
    { id: "extended", q: "Will my insurance help pay for a lens upgrade?", ok: 1, w: 9, k: ["extended health", "extended benefits", "blue cross", "sun life", "manulife", "private insurance", "insurance cover the lens"], n: ["cost", "lenses"],
      a: "Some plans may help. It depends on your own plan, and plans often change. Please ask your insurance company, so you have the most up-to-date information." },
    { id: "dropcost", q: "What will my drops cost?", ok: 1, w: 8, k: ["cost of drops", "price of drops", "drops cost", "drops covered", "pharmacare"], n: ["refill", "wait"],
      a: "It depends on the drops and the pharmacy, so we can't give you a price here. Your pharmacist can tell you the cost, and if your plan helps to pay for them." },
    { id: "refill", q: "I need a refill of my drops", ok: 1, w: 8, k: ["refill", "refills", "renew my prescription"], n: ["dropcost", "dropsin", "reach"],
      a: "Please check the label on your bottle or call your pharmacy. Dr. Talany usually includes refills for your routine medicines, so you may have some left. If you don't, please call the office." },
    { id: "c_back", q: "Can a cataract come back?", ok: 1, w: 9, k: ["cataract come back", "cataracts come back", "cataract grow back", "cataracts grow back", "cataract return"], n: ["c_pco", "c_prevent"],
      a: "No. Once a cataract is taken out, it does not come back. Months or years later, the thin skin behind the new lens can turn cloudy. A short laser treatment in the office can clear it. If your sight gets worse, call the office." },
    { id: "c_prevent", q: "Can I prevent or reverse a cataract?", ok: 1, w: 9, k: ["prevent cataract", "prevent cataracts", "reverse cataract", "reverse cataracts", "reverse a cataract", "prevent a cataract"], n: ["c_cat", "vitamins", "cataract"],
      a: "No. Cataracts are a normal part of getting older, and almost everyone gets them if they live long enough. Nothing has been proven to prevent or reverse them. Surgery is the only way to take one out." },
    { id: "vitamins", q: "Do eye vitamins help?", ok: 1, w: 9, k: ["vitamin", "vitamins", "supplement", "supplements", "lutein", "areds", "areds2", "blueberries", "carrots"], n: ["c_amd", "c_prevent"],
      a: "If your eyes are healthy, you don't need an eye vitamin. These help more:<br><br>Don't smoke. Eat leafy greens, colourful vegetables, fish, nuts and olive oil. Walk most days, and keep your blood pressure and blood sugar controlled. Wear sunglasses, and get your eyes checked regularly.<br><br>If Dr. Talany finds a certain stage of macular degeneration, he may recommend a specific vitamin called AREDS2. It can slow the disease, but it doesn't bring back vision. Please ask Dr. Talany or your pharmacist before you start one, especially if you smoke or take other medicines." },
    { id: "bot", q: "Are you a real person?", ok: 1, w: 4, k: ["are you real", "are you a real", "are you human", "are you a person", "are you ai", "are you a robot", "are you a bot", "chatgpt", "who am i talking to", "is this ai", "am i talking to a", "real person or"], n: ["reach"],
      a: "No. I'm an automated helper. I can only show answers the clinic wrote in advance. I'm not a doctor or nurse, and nobody is reading this chat." },
    { id: "legal", q: "Feedback or a concern", ok: 1, w: 5, k: ["sue", "lawyer", "malpractice", "lawsuit", "complaint", "complain", "negligence"], n: ["reach"],
      a: "I'm sorry you have a concern. I can't help with it here, but the office wants to hear from you. " + callUs }
  ];
  var BY = {}; QA.forEach(function (x) { BY[x.id] = x; });
  var CHIPS = ["book", "where"].concat(phone ? ["parking"] : [], ["long", "wheresx", "dropsin", "missed", "regdrops", "avoid", "cost"]);

  /* ---------- Matching ---------- */
  function near(a, b) { // true if a and b differ by one letter (or two swapped letters)
    if (a === b) return true;
    var la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
    var i = 0; while (i < la && i < lb && a[i] === b[i]) i++;
    if (la === lb) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
    return la > lb ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
  }
  function clean(s) {
    return s.toLowerCase().replace(/[‘’]/g, "'").replace(/\bdont\b/g, "don't").replace(/\bcant\b/g, "can't").replace(/\bdidnt\b/g, "didn't").replace(/\beyedrops?\b/g, "eye drops").replace(/\beye[rt] (?=drops?\b)/g, "eye ").replace(/[^a-z0-9àâçéèêëîïôûùüÿœ']/g, " ").replace(/\s+/g, " ").trim();
  }
  function isUrgent(t) {
    if (/(cant|can't|cannot|couldnt)see/.test(t.replace(/ /g, "")) && /[a-z']{11,}/.test(t)) return true; // typed with no spaces
    var s = t.replace(harmless, " ");
    if (willItHurt.test(s) && !happeningNow.test(s)) s = s.replace(/\b(hurt|pain|painfull?)\b/g, " ");
    if (urgentRe.test(s)) return true;
    return s.split(/[ -]/).some(function (w) { return w.length > 4 && !notUrgent[w] && urgentWords.some(function (u) { return near(w, u); }); });
  }
  function score(item, t, words) {
    if (item.need && !item.need.test(t)) return 0;
    var s = 0;
    item.k.forEach(function (k) {
      k = k.replace(/-/g, " ");
      if (k.indexOf(" ") > -1) { if ((" " + t + " ").indexOf(" " + k) > -1) s += 2 * (item.w || 1); return; }
      if (words.some(function (w) { return w === k || w === k + "s" || (k.length > 5 && near(w, k)); })) s += (item.w || 1);
    });
    return s;
  }
  /* The helper only gives an approved answer when it knows every word in the message. Unknown words may be a symptom
     it has never seen ("it's like looking through wax paper"), so those get the safety reply instead of a guess. */
  var KNOWN = {};
  ("affect causes explain remove a about after afternoon again all allowed also am an and any anyone anything appointment appointments are around as ask at available back be bed been before between bit both but by can can't cancel change clinic come could couldn't day days different do doctor doctors does doesn't doing don't done dr drop drops each early either else evening ever eye eyes family few find first for friday from front get getting give go going good got had happen happens has have he he's hello help her here hey hi him his hour hours how i i'd i'll i'm if in information instructions into is isn't it it's its just keep kind know last late later let like list little long look make many may me mean medicine medicines medication medications meet minutes monday month months more morning most much my name near need new next night no normal normally not now of off office offer ok okay old on once one only open or other our out over own part patient patients person place please post prescribed properly question questions really right said same say see she should so some someone something soon start still stop sure surgeon surgery surgeries take taking talany talany's tell than thank thanks that that's the their them then there there's these they thing things think this those thursday time times to today together tomorrow tonight too towards tuesday two until up us use used using usually vancouver very visit visits wait want was way we wednesday week weekend weekends weeks well were what what's when where where's which while who who's will with without won't work would yes yet you you're your yours george eyedrops op operation operations procedure prep put putting insert left cheek doing try redo another hand bottle trouble hard tips teach show steps done happening dose doses remember needed continue continuing allowed safe mine keeping daily miss missing wondering wanted got went desk building floor room hospital near entrance parking park wheelchair ramp elevator card id health insurance extra private option options eat food drink water fast solid morning shirt clothes glasses sunglasses adult daughter son wife husband friend mom mother dad father i've we're they're isnt doesnt wont im ive whats wheres hows whos id ur u pls plz r ya doc wear sleep keep watch tv bath hair face wash english speak talk website book online form paper consult consultation specialist nurse practitioner family send sent fee charge quote expensive take long recovery heal healing better clearly close closing friday's lunch lie flat awake matter accept accepting weights painful price priced included difference free goes went friendly closest nearest lot spot did kids child children")
    .split(" ").forEach(function (w) { KNOWN[w] = 1; });
  QA.forEach(function (i) { if (i.about) return; (i.k.join(" ") + " " + i.q).toLowerCase().replace(/[^a-z' ]/g, " ").split(" ").forEach(function (w) { if (w) { KNOWN[w] = 1; KNOWN[w + "s"] = 1; } }); });
  function unknown(t) {
    return t.split(" ").filter(function (w) {
      if (!w || KNOWN[w] || /^\d+(am|pm|th|st|nd|rd)?$/.test(w) || w === "zwillhurtz") return false;
      return !(w.length > 5 && Object.keys(KNOWN).some(function (k) { return k.length > 5 && near(w, k); }));
    });
  }
  /* ---------- Misspellings ----------
     Corrects words toward ones the helper knows. Symptom words win over ordinary ones, and the original wording is always
     checked for symptoms too, so a typo can never turn a symptom into an everyday question. */
  var SHORT = { u: "you", r: "are", ur: "your", wat: "what", wut: "what", wen: "when", wer: "where", wher: "where", were: "were", hw: "how", pls: "please", plz: "please", thru: "through", teh: "the", docs: "doctors", doc: "doctor", dr: "dr",
    whos: "who is", "who's": "who is", wheres: "where is", "where's": "where is", whats: "what is", whens: "when is", hows: "how is", doesnt: "doesn't", isnt: "isn't", wont: "won't", didnt: "didn't", im: "i'm", ive: "i've", youre: "you're", theres: "there is",
    prak: "park", pakr: "park", wify: "wifi", wfi: "wifi", kidz: "kids", sumone: "someone", becuase: "because", thier: "their", drps: "drops", dorps: "drops", eyer: "eye", mised: "missed", missd: "missed",
    b4: "before", frm: "from", posible: "possible", "1st": "first", da: "the", tha: "the", hte: "the", tehm: "them", wht: "what", waht: "what", wats: "what is", whats: "what is", whee: "where", whre: "where", com: "come", cna: "can", ot: "to", fo: "of", dos: "does", dose: "dose", doe: "does", apt: "appointment", appt: "appointment", appts: "appointments", docter: "doctor", drp: "drop", drk: "drink", drve: "drive", ther: "there", thre: "there", clinc: "clinic", cilnic: "clinic", clnic: "clinic", op: "operation", sx: "surgery", tmrw: "tomorrow", tmr: "tomorrow", b: "be", hosp: "hospital", msgs: "messages", ppl: "people", lense: "lens", lenes: "lens", hrs: "hours", mins: "minutes", hsi: "his", vishun: "vision", dubble: "double", glas: "glass", metl: "metal", blak: "black", dats: "that's", wanna: "want to", gonna: "going to", gotta: "have to", lemme: "let me", thx: "thanks", ty: "thanks", abt: "about", bout: "about", btwn: "between", shud: "should", shoud: "should", shld: "should", cud: "could", wud: "would", kno: "know", bak: "back", aftr: "after", befor: "before", befour: "before", agin: "again", brng: "bring", proply: "properly", propely: "properly", mae: "make", oldd: "old", becus: "because", cuz: "because", cos: "because", bcoz: "because", terigium: "pterygium", terygium: "pterygium", tirigium: "pterygium", iol: "iol", pian: "pain", hert: "hurt", hurst: "hurts", puss: "pus", eyball: "eyeball" };
  var SYMPTOMS = "blurry blurred vision swollen swelling flashes floaters curtain bleeding blood painful foggy watering stuck hurts scratch scratched infection infected discharge itchy burning spots black weird sight wrong something everything headache dizzy stitches shadow double injury sudden suddenly worse getting emergency redness gritty crusty".split(" ");
  function dist(a, b, max) { // letters added, dropped, changed or swapped
    if (Math.abs(a.length - b.length) > max) return 9;
    var d = [], i, j; for (i = 0; i <= a.length; i++) { d[i] = [i]; for (j = 1; j <= b.length; j++) d[i][j] = i ? 0 : j; }
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++) {
      var c = a[i - 1] === b[j - 1] ? 0 : 1; d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + c);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
    }
    return d[a.length][b.length];
  }
  var DICT = null;
  function dict() {
    if (DICT) return DICT;
    var seen = {}; DICT = [];
    function add(w) { w = w.replace(/[^a-z']/g, ""); if (w.length > 3 && !seen[w]) { seen[w] = 1; DICT.push(w); } }
    QA.forEach(function (i) { (i.k.join(" ") + " " + i.q).toLowerCase().split(/[ -]/).forEach(add); });
    Object.keys(KNOWN).forEach(add); Object.keys(EXTRA).forEach(add);
    "myself nobody would rather alive waking sleep dying goodbye point hopeless anymore everyone better without living tired burden disappear glaucoma meaning damage general turmeric aspirin operation surgery surgeon cataract cataracts weekends human about".split(" ").forEach(add);
    return DICT;
  }
  function best1(w, list, max) {
    var b = null, bd = 9; list.forEach(function (k) { var d = dist(w, k, max) + (k[0] === w[0] ? 0 : .5); if (d < bd) { bd = d; b = k; } });
    return bd <= max + .4 ? b : null;
  }
  /* "whereisparking", "curtainovermyvision": splits a run of words, only when every piece is a word the helper knows. */
  var PIECES = null, JOINED = "a i in on of is it to my me we do so no at be by he us if or as an am up the and out red hot see sea from over all left right side hurt hurts pain sore eyelid inject injection since has had was bad not now very really when what where how who can cant you your are im ive its dont after before near new one two get got go for".split(" ");
  function split(w) {
    if (w.length < 6 || w.length > 60) return null;
    if (!PIECES) { PIECES = {}; JOINED.concat(SYMPTOMS, dict(), Object.keys(KNOWN).filter(function (k) { return k.length > 2; })).forEach(function (k) { PIECES[k] = 1; }); }
    var best = [[]]; // fewest pieces that make up the first n letters
    for (var n = 1; n <= w.length; n++) for (var i = Math.max(0, n - 14); i < n; i++) {
      if (best[i] && PIECES.hasOwnProperty(w.slice(i, n)) && (!best[n] || best[i].length + 1 < best[n].length)) best[n] = best[i].concat(w.slice(i, n));
    }
    var r = best[w.length]; return r && r.length > 1 && w.length / r.length >= 2.6 ? r.join(" ") : null;
  }
  function fix(t) {
    var inDict = { weather: 1, hiring: 1, married: 1, question: 1, water: 1, waiter: 1, brother: 1, sister: 1, friend: 1, house: 1, money: 1, music: 1, whole: 1, entire: 1, yesterday: 1, dose: 1, doses: 1, coffee: 1, lunch: 1 }; dict().forEach(function (w) { inDict[w] = 1; });
    return t.replace(/\bwere (is|are|can|do|does|should) /g, "where $1 ").replace(/\b(how (?:much|long|many)|what|when|where) dose\b/g, "$1 does").replace(/\bcat a (ract|rack|act)\b/g, "cataract").replace(/\b(glock|glow|glau) (oma|coma)\b/g, "glaucoma").replace(/\b(4|for) (?=(my|the|a|surgery|operation|me|him|her)\b)/g, "for ").replace(/\b2 (?=(the|go|my|clinic|see|be|get|come|bring)\b)/g, "to ").replace(/ n (?=[a-z])/g, " and ").replace(/\bbc (?=(of|i|my|the|it)\b)/g, "because ").replace(/\b(my|left|right|his|her) (i|aye|ey|eyr|eya|iye)\b(?! (am|have|was|will|can))/g, "$1 eye").replace(/\bspash\w*/g, "splashed").replace(/\bcleener\b/g, "cleaner").replace(/\bsyndrom\b/g, "syndrome").split(" ").map(function (w) {
      if (SHORT.hasOwnProperty(w)) return SHORT[w];
      if (w.length < 5 || KNOWN[w] || inDict[w] || /\d/.test(w)) return w;
      var max = w.length > 6 ? 2 : 1;
      return best1(w, SYMPTOMS, 1) || best1(w, DICT, 1) || split(w) || (max > 1 && (best1(w, SYMPTOMS, w.length > 8 ? 2 : 1) || best1(w, DICT, 2))) || w;
    }).join(" ");
  }
  /* ---------- Everyday questions, however they are typed ----------
     Puts a message into plain standard words (operation, procedure, op = surgery; mom, dad, he = I) and checks it against the patterns below.
     It runs after the symptom checks, every word must be one it knows, and it can only choose an approved answer. */
  var PLAIN = [
    [/\blaser (procedures?|treatments?|surgery|operations?)\b/g, "laser"], [/\beye checks?\b/g, "visit"],
    [/\b(family|regular|referring|own|primary) (doctor|dr|physician)\b|\bgp\b|\b(my|our|the) own (optometrist|doctor)\b|\boptom\w*\b|\beye ?doctor (who|that) (sent|referred)\b/g, "gp"],
    [/\b(metal|plastic|eye|clear)( \w+)? (cover|over|shield|patch|guard)\b|\bpatch\b|\bshields\b/g, "shield"],
    [/\b(cataract|eye|the|my|his|her)? ?(operations?|operating|procedures?|surgeries|surgery|surgical|surgically)\b/g, " surgery"], [/\bcataracts? (removal|removed|fixed|taken out|out)\b/g, "surgery"], [/\bcataract surgery\b/g, "surgery"],
    [/\b(appointments?|visits?|exams?|examination|consults?|consultation|check ?ups?|check up|checkups?|check-ups)\b/g, "visit"], [/\b(office|practice|centre|center)\b/g, "clinic"],
    [/\b(dr|doctor)?\.? ?talany('?s)?\b|\b(the )?(surgeon|doctor|doc|specialist|ophthalmologist|physician)\b/g, "doctor"],
    [/\b(behind the wheel|drives|driving|drove)\b/g, "drive"], [/\b(specs|spectacles|eyeglasses|glases)\b/g, "glasses"],
    [/\b(costs?|prices?|pricing|fees?|charges?|charged|covers?|covered|coverage|free|paid|pays|paying|payments?|expensive|money|bucks|dollars)\b/g, "pay"], [/\b(care ?card|services card|health card|medical card|bc card|medical services plan|bc medical)\b/g, "card"],
    [/\b(my|our|your|his|her) (elderly |old )?(mom|mum|mother|dad|father|grandma|grandmother|grandpa|grandfather|parents?|wife|husband|partner|aunt|uncle)('s)?\b|\b(mom|mum|mother|dad|father|he|she|they|patients?|we)\b/g, "i"], [/\b(he's|she's|they're|we're)\b/g, "i'm"]
  ];
  function plainWords(f) { PLAIN.forEach(function (p) { f = f.replace(p[0], p[1]); }); return f.replace(/\s+/g, " ").trim(); }
  var EXTRA = {}; // harmless words the older list lacks
  ("service animal animals guide dog dogs pet pets support transfer release medical scene scent scents scented perfume perfumes cologne fragrance aftershave refill refills refilled renew renewal video virtual virtually telephone zoom telehealth vitamins vitamin fish oil waste drugstore supplements supplement lutein areds multivitamin multivitamins omega blueberries carrots diet foods healthy prevent prevented prevention reverse reversed dissolve cured cure grow grows regrow removed return apart gap cheque cheques mastercard interac amex methods method accept accepted options option penalty cancellation cancelling disability employer leave sick tax credit paperwork complete fill fills extended benefits benefit manulife blue cross upgrade upgrades upgraded premium plan plans pharmacare pharmacies pharmacist pharmacy pick scans scan pictures imaging second gap schedule scheduled booked quickly hang family relatives dentures denture hearing aids aid jewelry jewellery earrings lotion polish insulin metformin usual medications medication show shows missing charge charges live long enough really actually routine remote person bottle low running same step happens explain exactly mean means meaning disease kind kinds type types word called told told might anyone somebody else besides conditions condition deal deals problems care treat treats treated take takes taken taking put puts laptop computer ipad tablet email emails text reminder reminders volunteer job again normal normally good see seeing clear clearly vision sight read reading soon many days how's works outside years year old adult adults only between each bottles different order time first second both gap space apart plan planned planning traffic stuck letter back copy report consult translate translator translating interpret interpreter somebody speaks farsi korean mandarin cantonese punjabi hindi spanish tagalog persian chinese japanese vietnamese russian german italian portuguese somali urdu thinner thinners stop stopping eating drinking eat drink breakfast fast fasting self refer refers referred sent sends canada newcomer immigrant yet there's there im concern concerned concerns manager happy unhappy complain options option choices choice implant implants iol iols lens lenses sort sorts possible complications complication risk risks wrong safe dangerous anything everything something things thing free street corner exact exactly escort alone myself himself herself bus train taxi uber car park parked parking lot garage underground fax phone number numbers front desk line reach wear wearing contacts contact remove take out leave less dependent rid without use using used needed need needs anymore lie still awake asleep sleep knocked happen go goes going step steps shown does's during whole long length takes minutes hours hour day days week weeks month months tv show watch screen news book books novel drops drop eye eyes in inside into landed land goes went tell sure if another tips tip best way trouble correct correctly properly right way technique easy easiest nozzle keep keeps continue continuing regular normal usual old glaucoma dry laser lasers offer offers done do for of with to by on at from about after before during following afterwards afterward post pre until till next tonight evening weekend lunch open closed close closing shower showering bathe bath wash hair face swim swimming swimming gym exercise exercising running run weights yoga makeup pool receive received confirm confirmed status check checking checked reschedule move moved change changed date cold sick records record file copies request forms form sign fill filled paperwork leave note insurance pay visa mastercard debit cash cheque credit cards upgrade upgraded premium fancy extra ontario alberta visiting visitor tourist international student province someone's blue cross pacific extended plan benefits employer pharmacare pharmacy pick picking picked pickup ride checklist mind curious question quick hello hi hey please thanks thank sorry wondering wonder info information dear kindly sir madam ma'am morning afternoon tomorrow today cataract cataracts cornea corneal diabetes diabetic mom surgery visit clinic doctor gp card pay shield drive glasses i hospital city floor entrance building address walk walking far close nearest station skytrain accessible wheelchair walker elevator stairs ramp washroom bathroom toilet restroom wifi internet kids children child kid babies baby pediatric toddler teenager lost lose losing paper papers sheet instructions instruction again print find missed miss forgot forget late running report experience trained training study studied school background robot human person real bot computer talking chat syndrome stye chalazion vs versus pterygium fuchs keratoconus uveitis astigmatism presbyopia macular degeneration epiretinal membrane blepharitis amd erm retinopathy haze capsule yag definition chatbot ai automated staff member honestly answering answers helper machine diagnosed suspect says says. anymore cab stopped replaced replacement depend trouble finding places bc because process surfer surfers surfer's performed consultation simple words plain english speak speaks language languages").split(" ").forEach(function (w) { EXTRA[w] = 1; });
  var OPIN = /\b(should i (get|have|do|choose|pick|go)|best for|right for|better for|recommend|suggest|worth|which (lens )?(is|would be) (best|better)|for my (eyes?|case|situation)|good candidate|serious|normal (that|for)|is (it|this|that) normal|dangerous)\b/;
  // [answer, pattern in plain words, not if, may also answer past the medicine check]
  var EVERYDAY = [
    // answers Dr. Talany added in December 2026
    ["records", /\b(cop(y|ies)|get|request|send|need|have|see|transfer|release|forward|access|obtain|ask for)\b.*\b(records?|my (file|chart))\b|\brecords? (request|transfer|release)\b|^(my )?(medical |eye |health )?records$/, /\b(drops?|medic(ine|ation)s?|gp|report|lens|private|privacy|safe|hack\w*|delete|who|privately|his|her|their|instructions?)\b/],
    ["animals", /\b((service|guide|support|therapy|assistance|seeing eye) (dogs?|animals?)|(bring|take|allow\w*|welcome|come with|with)\b.*\b(dogs?|pets?|animals?))\b/, /\b(scratch\w*|lick\w*|bit|bite|bites|poke\w*|paw\w*|hit|hurt|allerg\w*|drops?|walk\w*|bend\w*|after|hair)\b/],
    ["missfee", /\b(pay|penalty|fined?|penali\w+)\b.*\b(miss\w*|cancel\w*|no ?shows?|not (come|show)|(don't|can't|didn't) (come|show|make it)|no come|forg[eo]t)\b|\b(miss\w*|cancel\w*|no ?shows?|not (come|show)|(don't|can't|didn't) (come|show|make it)|no come|forg[eo]t)\b.*\b(pay|penalty|fined|a fine|penali\w+)\b|\bno ?shows?\b/, /\b(drops?|dose|is (it|that) fine)\b/],
    ["payhow", /\b(debit|credit|cash|cheques?|visa|mastercard|amex|interac|e ?-?transfer|apple pay)\b|\b(take|accept|by|with|use) (a )?(personal )?(checks?|cards?)\b|\bhow\b.*\b(do|can|should|could|would) i pay\b(?! (for|less))|\bpay (methods?|options?|types?)\b|\bways? (to|of|i can) pay\b|\bwhat (kinds? of |types? of |forms? of )?pay\b.*\b(accept|take)\b/, /\b(services|msp|health|referral|refill|miss\w*|cancel\w*|new card|drops?)\b/],
    ["remote", /\b(video|virtual|virtually|telehealth|telemedicine|zoom|facetime|remote|remotely|over the (phone|computer)|(by|on the|on|via) (the )?(tele)?phone|(tele)?phone (visit|call visit|or video))\b/, /\b(watch|surgery|drops?|number|refill\w*|renew\w*|reach|book|make|schedule|cancel|change|reschedule|clean|use my|look\w*|screen|results?|referral|explain\w*)\b/],
    ["forms", /\b(forms?|note|paperwork|letter|papers)\b.*\b(work|insurance|disability|tax credit|leave|sick|employer|school|benefits|job|boss)\b|\b(work|insurance|disability|sick|employer|leave|doctor|medical|job|tax credit)('?s)?\b.*\b(forms?|note|paperwork|letter)\b/, /\b(icbc|referral|refer\w*|gp|bring|online|new patient|how long|when can|lost|drops?)\b/],
    ["secondeye", /\b(both|second|other|two|2nd|2|each|next|1st|first) eyes?\b.*\b(surgery|done|same (day|time)|apart|wait|how long|when|how soon|weeks?|months?|gap|together)\b|\b(surgery|done|same (day|time)|apart|wait|how long|when|how soon|weeks?|months?|gap|between|together)\b.*\b(both|second|other|two|2nd|2|each|next) eyes?\b|\bbetween\b.*\b(surgery|eyes)\b/, /\b(glasses|see|vision|drops?|drive|pay|look\w*|shield|work|fly|visit|only|better|should|says?|said|right|think|recommend)\b/],
    ["ownoptom", /\bgp\b.*\b(after|post ?-?op|follow ?-?ups?|following)\b|\b(after|post ?-?op|follow ?-?ups?)\b.*\bgp\b/, /\b(glasses|letter|report|copy|send|know|told|says|said|refer\w*|prescription|results?|before)\b/],
    ["sxwait", /\b(how (long|soon|many (weeks|months|days)|quickly|fast)|wait|waiting|when)\b.*\b(until|till|for|before|get|have|book|booked|scheduled|between)\b.*\bsurgery\b|\bvisit\b.*\b(until|to|and|before|then)\b.*\bsurgery\b.*\b(how long|wait|weeks|months|time)\b|\bsurgery\b.*\b(wait ?(time|list)?|waitlist|how soon|booked|scheduled)\b/, /\b(after (the |my )?surgery|what time|eat|drink|drops?|second|eyes|drive|glasses|arrive|work|fly|take|last|bring|come with|hospital|contacts?|stop|room|area|during|while|stay|recover\w*|shower|see|should|think|older|bend|says?|said|ok|safe|worse)\b/],
    ["famwait", /\b(wait|waiting|stay|sit|hang around)\b.*\b(surgery|hospital|operating)\b|\b(surgery|hospital)\b.*\b(wait|waiting|stay|sit|hang around)\b/, /^when\b|\b(how (long|soon|many)|when (can|do|does|will|is|are|should)|wait (for|until|till|to|time|list)|before|after|overnight|list|months?|weeks?|days?|delay|drops?|awake|still|home)\b/],
    ["sxmeds", /\b(pills?|medic\w*|meds|insulin|metformin|tablets?|prescriptions?)\b.*\b(surgery|morning of|day of)\b|\b(surgery|morning of|day of)\b.*\b(pills?|medic\w*|meds|insulin|metformin|tablets?)\b/, /\b(stop\w*|skip\w*|after|drops?|double|half|less|more|reduce|missed|forgot|bring|list|ibuprofen|advil|aleve|tylenol|herbal|ativan|flomax|tamsulosin|ozempic|pain|sleep\w*|allerg\w*|thinners?|new|mix\w*|two|extra|how (many|much)|instead|give me|anxi\w*|calm|relax\w*|adjust|change|lower|cut)\b/, 1],
    ["scent", /\b(scents?|scented|perfumes?|cologne|fragrances?|after ?shave)\b/, /\b(surgery|hospital|eyes?|got|spray\w*|splash\w*)\b/],
    ["extended", /\b(extended|blue cross|sun ?life|manulife|canada life|green ?shield|desjardins|private (insurance|plan)|work (insurance|plan|benefits)|benefits|third party|my (insurance|plan))\b|\binsurance\b.*\blens(es)?\b|\blens(es)?\b.*\binsurance\b/, /\b(forms?|paperwork|drops?|travel|risks?|glasses|msp)\b/],
    ["refill", /\b(refill\w*|renew\w*)\b.*\b(drops?|prescription|bottle|medic\w*|meds|rx)\b|\b(drops?|prescription|bottle|medic\w*|rx)\b.*\b(refill\w*|renew\w*)\b|^(i |need |can |get |have |a |my |do |any |how |to |please |for |you |request )*refills?( please)?$|\b(get|need|order|want|pick up)\b.*\bmore (of )?(my |the |her |his )?(prescri\w+ )?(eye )?drops\b|\b(another|new|next) bottle\b.*\bdrops\b|\b(run|running|almost|nearly|runs) (low|out)\b.*\bdrops\b|\bdrops\b.*\b(run|running|almost|nearly|runs) (low|out|finished|done|empty|gone)\b|\b(almost|nearly) (out|finished|done)\b.*\bdrops\b|\bdrops\b.*\bfinish(ing)? soon\b|\b(send|call in|fax|write)\b.*\b(rx|prescription)\b.*\b(drops|pharmacy)\b/, /\b(stop\w*|skip\w*|days|weeks?|months?|ago|yesterday|since|wrong|double\w*|glasses|contact lens(es)?|my contacts|already|last|which|instead|should i|expired?|old|friend\w*|different|switch\w*|chang\w*|someone|allerg\w*|share|borrow|early|too (fast|quick\w*|soon)|lost|spill\w*|without)\b/, 1],
    ["dropcost", /\bdrops?\b.*\b(pay|pharmacare|pharmacy|pharmacies|insurance|plan|benefits)\b|\b(pay|pharmacare|pharmacy|pharmacies|insurance|plan|benefits|buy|pick up)\b.*\bdrops?\b/, /\b(refill\w*|renew\w*|more|run|ran|out|stop\w*|skip\w*|afford|artificial|tears|over the counter|wrong|instead|shar\w*|gave|said|told|cheaper|generic|different|switch\w*|chang\w*|without|less|same as|allerg\w*|visit)\b/, 1],
    ["c_back", /\bcataracts?\b.*\b(com(e|es|ing) back|grows? back|return|regrow|reoccur|recur|get another|back again)\b|\b(com(e|es|ing) back|grow back|return)\b.*\bcataracts?\b/, /\b(i think|my vision|my sight|when (can|do)|return to|go back|work|blurry|drops?|visit|if i|do i have|diabet\w*)\b/],
    ["c_prevent", /\b(prevent\w*|avoid (getting )?|revers\w*|cure|dissolve|shrink|get rid of|slow (down )?|stop (getting )?)\b ?(a |the |my |of )?\bcataracts?\b|\bcataracts?\b.*\b(prevent\w*|revers\w*|without surgery|go away|cured?|dissolv\w*|shrink|from (getting|forming|growing))\b|\b(without|instead of|other than|no) surgery\b.*\bcataracts?\b|\bdrops?\b.*\b(cure|dissolve|fix|remove|for)\b.*\bcataracts?\b/, /\b(after|my drops|stop (my|the|taking|using)|laser|risk|infection|should i|best|glaucoma)\b/, 1],
    ["vitamins", /\b(vitamins?|multivitamins?|supplements?|lutein|zeaxanthin|areds ?2?|omega ?3?s?|fish oil|blueberr\w*|carrots?|diet|(foods?|eat\w*) .*\b(good|help\w*|healthy|better|best)\b.*\b(eyes?|vision|sight|eyesight))\b/, /\b(stop\w*|surgery|before|blood|thinners?|allerg\w*|drops?|together|mix\w*|with my|pills?|medic\w*|instead|replace\w*|injections?|too many|how (many|much)|dose)\b/, 1],
    ["tests", /\b(what|which|kinds?|any|will|do|does)\b.*\b(tests?|scans?|check|checked|pictures|imaging|done)\b.*\b(first|visit|new patient)\b|\bfirst (time|visit|day)\b.*\b(tests?|scans?|check|checked|happens?|expect|pictures)\b|\b(what happens|what to expect|expect)\b.*\b(first visit|visit)\b/, /\b(surgery|results?|glasses|how long|bring|drive|child\w*|pay|book|drops?|miss\w*|late|after|before|blood|driving)\b/],
    ["sxbring", /\b(hearing aids?|dentures?|jewel\w*|wedding ring|earrings?|make ?-?up|nail polish|lotion)\b.*\b(surgery|hospital)\b|\b(surgery|hospital)\b.*\b(hearing aids?|dentures?|jewel\w*|wedding ring|earrings?|make ?-?up|nail polish|lotion)\b/, /\b(after|when|how long|again)\b/],
    ["bot", /\b(are you|is this|is it|am i|is that|are these|you're|you)\b.*\b(robot|bot|chatbot|ai|machine|human|real (person|human|staff|doctor)|automated)\b/, /\b(refer|talk to|speak to|reach)\b/],
    ["wifi", /\b(wifi|internet|get online)\b/], ["washroom", /\b(washrooms?|bathrooms?|toilets?|restrooms?)\b/, /\b(after|surgery)\b/],
    ["access", /\b(wheelchair|walker|elevators?|ramp|accessible|stairs|scooter)\b/, /\bsurgery\b/],
    ["transit", /\b(bus|buses|skytrain|transit|train|canada line|subway)\b/, /\b(after|surgery|home|doctor|he|did|trained?|background)\b/],
    ["parking", /\b(park|parking|parked|parkade)\b|\bput (the |my )?car\b|\bleave (the |my )?car\b/],
    ["legal", /\b(concerns?|complain\w*|complaint|unhappy|feedback)\b.*\b(about|talk|treated|who|file|make|service|staff)\b|\b(talk|speak|who|where|send|leave|give)\b.*\b(concerns?|complaints?|feedback)\b/, /\b(eyes?|vision|sight|drops?)\b/],
    ["icbc", /\bicbc\b/], ["lost", /\b(lost|lose|can't find|cannot find|misplaced|another copy|threw out)\b.*\b(papers?|sheets?|instructions?|pages?|handouts?|booklet)\b/],
    ["late", /\b(late|traffic|held up)\b.*\b(visit|arriv\w*|there|come|happens)\b|\b(visit|arrive|there)\b.*\b(late|traffic)\b|\b(miss|missed)\b.*\bvisit\b|\brunning late\b/, /\b(pay|lately|drops?)\b/],
    ["lang", /\b(speaks?|languages?|translat\w*|interpret\w*)\b.*|\b(farsi|korean|mandarin|cantonese|punjabi|hindi|spanish|persian|chinese|tagalog|vietnamese|russian)\b/, /\b(them|numbers|results|speak (to|with)|husband|wife|son|daughter|friend|someone)\b/],
    ["children", /\b(sees?|treats?|take|takes|accept|patients?|doctor|visit|only|for|work with)\b.*\b(children|kids?|child|babies|baby|toddlers?|teenagers?|pediatric)\b|\b(children|kids?|child|pediatric)\b.*\b(doctor|see|treat|patients?|visit)\b/, /\b(bring|with me|come|wait)\b/],
    // medicine answers Dr. Talany approved: tight patterns only
    ["wait", /\b(how long|how much time|time|minutes?|wait|gap|space)\b.*\bbetween\b|\b(all|both|two|three)\b.*\bdrops\b.*\b(same time|at once|together|one after)\b|\b(order|first)\b.*\bdrops\b|\bdrops\b.*\b(order|which first)\b/, /\b(stop|skip|double|wrong|visits?|surger(y|ies)|eyes get|many times|often)\b/, 1],
    ["unsure", /\b(not sure|unsure|can't tell|cannot tell|don't know|if)\b.*\bdrops?\b.*\b(in|inside|landed|went|go|goes|got|missed)\b/, /\b(stop|double|wrong|which|bottle|before|surgery)\b/, 1],
    ["regdrops", /\b(keep|continue|still|keep on)\b.*\b(regular|normal|usual|old|glaucoma|dry eye|other) (eye )?drops\b/, /\b(stop|skip|which|how (often|many|much)|bottle|mix|together|new)\b/, 1],
    ["thin", /\b(stop|keep|continue|take|taking|on|pause|ok)\b.*\b(blood thinners?|thinner medicines?|aspirin|eliquis|xarelto|warfarin|plavix)\b|\b(blood thinners?|aspirin|eliquis|xarelto|warfarin|plavix|thinner medicine)\b.*\b(stop|keep|take|before)\b/, /\b(take|taking) (\w+ )?aspirin with\b|\bcan i take aspirin\b(?!.*\b(surgery|before|still|keep)\b)|\b(stopped|already|laser|injection|missed|forgot|double|two|bleed\w*|after|pills? (look|changed)|shar\w*|skip\w*|mix\w*|ibuprofen|advil|herbal)\b/, 1],
    ["dropsin", /\b(how|tips?|best way|easiest|trouble|correct|properly|technique|show)\b.*\b(put|puts|putting|use|using|get|getting|apply|instill|do)\b.*\bdrops?\b|\btips? (for|on)\b.*\bdrops?\b/, /\b(how (often|many|much|long)|time|stop|which|when|after|start|different|all|refill|more|run|out|mix)\b/, 1],
    ["examdrive", /\b(drive|ride)\b.*\bvisit\b|\b(get|take me|go) home\b.*\bvisit\b|\bvisit\b.*\b(drive|ride home|take me home)\b/, /\b(surgery|bus|park|how long|plan|ask|with me|talk|wait|referral)\b/, 1],
    ["shield", /\b(when|how long|how many|wear|all day|only|sleep|night|keep)\b.*\bshield\b|\bshield\b.*\b(when|how long|wear|on|off|sleep|night)\b/, /\b(stop|tape|lost|broke|fell|already|stuck)\b/, 1], ["tape", /\btape\b/, /\b(came|fell|lost|skin)\b/],
    ["food", /\b(eat|eating|food|drink|drinking|breakfast|fast|fasting|coffee|water)\b.*\b(before|morning|surgery)\b|\bsurgery\b.*\b(eat|drink|fast)\b/, /\b(after|wash|shower|alcohol|in my)\b/],
    // visits after surgery, driving, work
    ["followup", /\b(when|how many|how often|what day|how soon)\b.*\b(visit|come back|go back|see (the )?(doctor|you)|return)\b.*\bsurgery\b|\bsurgery\b.*\b(visit|come back|go back to (the )?clinic|see (the )?doctor)\b.*\b(when|how many)\b|\bvisits? after surgery\b|\bafter surgery visits?\b/, /\b(before|first|book|glasses|work|see (better|good|clear)|until surgery|drive)\b/],
    ["driving", /\bdrive\b.*\b(again|after (the )?surgery|surgery)\b|\bsurgery\b.*\bdrive\b|^(when|how soon|how long)\b.*\bdrive\b/, /\b(home|visit|to surgery|me|someone|dilat\w*)\b/],
    ["ridehome", /\b(escort|ride|drive me|drive myself|pick (me )?up|take me home|taxi|uber|go home|get home|alone|by myself|home)\b.*\bsurgery\b|\bsurgery\b.*\b(escort|ride|drive me|drive home|take me home|pick (me )?up|taxi|uber|go home|get home|home alone|home by myself)\b/, /\b(when can|how soon|same day|stay|how long|visit|drops?)\b/],
    ["work", /\b(back to|return to|go to|returning to|off|miss|do)\b.*\b(work|job|volunteer\w*)\b.*\b(after|surgery)\b|\bsurgery\b.*\b(work|job|volunteer)\b|\bback to (my |volunteer )?(work|job)\b/, /\b(how (does|do|is)|it work|note|form|letter|works|outside)\b/],
    ["screens", /\b(tv|television|laptop|computer|phone|screens?|ipad|tablet|read|reading|books?)\b.*\b(after|surgery|next day|recovery)\b|\bsurgery\b.*\b(tv|laptop|computer|use (my |the )?phone|screens?|ipad|read)\b/, /\b(call|glasses|number|visit|reading glasses)\b/],
    ["reports", /\bconsult letter\b/], ["improve", /\b(when|how long|how many|how soon|days|until|till)\b.*\b(see|vision|sight|seeing)\b.*\b(better|clear|clearly|good|normal|normally|again|improve\w*|perfect)\b/, /\b(wait|doctor|not|visit|can't|before surgery|stay|still|glasses)\b/],
    ["glasses", /\b(new |my |the |old |buy |need |wear )?\bglasses\b.*\b(after|surgery)\b|\bsurgery\b.*\bglasses\b/, /\b(not|no|without|less|don't|won't|dependent|rid|never|stop|bring|anymore|so i)\b/],
    ["rle", /\b(not|no|without|less|don't|won't|rid|never|stop|anymore)\b.*\bglasses\b.*\b(surgery|fix|doctor|clinic)\b|\b(surgery|lens exchange)\b.*\b(not|no|without|less|don't|won't|rid|never|stop)\b.*\bglasses\b|\b(lens (exchange|replacement)|lasik|refractive)\b/, /\b(after|will i|cataracts?|retina\w*|had|should)\b/],
    // surgery
    ["avoid", /\b(what|anything|things|list)\b.*\b(not (to )?do|avoid|not allowed|can't (i )?do|shouldn't|restrictions?|should i not)\b.*\b(after|surgery)\b|\bsurgery\b.*\b(not do|avoid|not allowed|restrictions?)\b|\b(shower\w*|bathe|bath|wash (my |his |her )?(hair|face)|swim\w*|gym|exercis\w*|yoga|jog\w*|golf|lift\w*|garden\w*)\b.*\b(after|surgery)\b|\bsurgery\b.*\b(shower|bathe|swim\w*|gym|exercise|lift|run|running)\b/, /\b(before|day of|to surgery|already|morning of)\b/],
    ["sxday", /\b(how long|how many (minutes|hours)|how much time)\b.*\b(surgery|hospital)\b|\bsurgery\b.*\b(how long|how many (minutes|hours)|take long)\b|\b(what (will )?happens?|walk me through|step by step|what.*expect|how does)\b.*\bsurgery\b|\bsurgery\b.*\b(what happens|step by step|happens)\b|\b(awake|asleep|put (me |you |i )?(to|under) ?(sleep)?|knocked out|sedat\w*|anesthe\w*|anaesthe\w*)\b/, /\b(wrong|if|after|until|wait|between|before|heal|recover\w*|last|glasses|drive|see|shield|drops?|feel)\b/],
    ["sxbring", /\b(bring|wear|pack)\b.*\b(surgery|hospital)\b|\bwhat\b.*\b(need|take)\b.*\b(surgery|hospital)\b|\b(surgery|hospital)\b.*\b(bring|take with|wear|pack)\b/, /\b(after|someone|husband|wife|friend|ride|how long|contacts?|glasses|medic\w*|drops?|pills?|card every|referral|need (a )?surgery|shield|off|arrive|time|when)\b/],
    ["sxtime", /\b(what time|when)\b.*\bsurgery\b|\bsurgery\b.*\bwhat time\b/, /\b(after|before|eat|drive|bring|work|done|stop|see|visit|glasses|fly|should i (have|get))\b/],
    ["wheresx", /\b(where|which (hospital|building|place)|what (hospital|building)|same (place|clinic|building|address))\b.*\bsurgery\b|\bsurgery\b.*\b(done|happen|performed) (at|in)\b|\bsurgery\b.*\b(where|which hospital|what hospital|same (place|clinic|building)|address|location)\b/, /\b(park|when|who|after|bring)\b/],
    ["fly", /\b(fly|flying|flight|plane|travel\w*|vacation|trip)\b/, /\b(flies|book me|see)\b/],
    ["risks", /\b(risks?|complications?|go wrong|goes wrong|safe|danger\w*|side effects?)\b.*\bsurgery\b|\bsurgery\b.*\b(risks?|complications?|go wrong|goes wrong|safe)\b/, /\b(wait|delay|postpone|for me|my age|if i|diabet\w*|after|drive|his|he|how many|rate|had|doctor)\b/],
    ["change", /\b(move|change|reschedule|cancel|postpone|switch|push)\b.*\b(surgery|visit|date)\b|\b(cop(y|ies)|get|request|send|need)\b.*\b(records?|file|papers about|test results?)\b/, /\b(drops?|medic\w*|gp|report|lens)\b/],
    // visits
    ["contactsvisit", /\bcontacts?( lens(es)?)?\b.*\b(visit|before|come|wear|take out|remove)\b|\b(wear|take out|remove)\b.*\bcontacts?\b/, /\b(surgery|after|contact (you|us|the|number)|reach|phone)\b/],
    ["gp", /\b(refer|referring|send)\b.*\b(patients?|someone to you)\b|\b(i am|i\'m) (a |an |from a )?(\w+ )?gp\b|\breferring\b.*\bto you\b|\b(we are|calling from) (a |an )?(gp|optometry) clinic\b/, /\b(my gp|me)\b/],
    ["long", /\b(how long|how many hours|how much time|long)\b.*\bvisit\b|\bvisit\b.*\b(how long|take long|how many hours)\b/, /\b(wait|until|till|surgery|before|get a|get in|after|see)\b/],
    ["bring", /\b(bring|need|take|have)\b.*\b(visit|first time|card|glasses|clinic)\b|\bchecklist\b/, /\b(surgery|hospital|referral|someone|something|husband|wife|friend|son|daughter|interpreter|new glasses|ride|drive|without|pay|book|less|see|after|doctor|long|bus|park|take care|laser|care)\b/],
    ["waitlist", /\b(get|got|receive|received|check|status|sent|know|have)\b.*\breferral\b|\breferral\b.*\b(received?|got|arrived?|status|there|sent)\b|\bwait ?(time|list|ing list)s?\b|\b(call|called|hear)\b.*\bvisit\b.*\bhow long\b|\b(how long|when)\b.*\b(call|hear)\b.*\bvisit\b|\b(how long|how soon|wait|when)\b.*\b(get (a|an|in)|to see|for a|wait for|until|till)\b.*\b(visit|doctor|you)\b/, /\b(without|need|fax|surgery|after|no referral|don't have)\b/],
    ["newglasses", /\b(test|prescription|new|update|check|buy|sell|order|visit|measure\w*|need)\b.*\bglasses\b|\bglasses\b.*\b(test|prescription|visit|sell|buy|check)\b|\beye test\b/, /\b(surgery|after|bring|less|without|not|no|wear|old|my glasses)\b/],
    ["noref", /\bself ?refer\b|\bneed\b.*\b(referral|gp|doctor to (send|refer))\b|\b(without|no|don't have|haven't got)\b.*\b(referral|gp)\b|\b(doctor|gp) (have to|has to|need to|needs to|must) (send|refer)\b|\b(no|without|don't have) (msp|card)\b|\b(ontario|alberta|another province|out of province|tourist|international student)\b/, /\b(fax|send a patient|surgery)\b/],
    ["reports", /\b(send|sends|letter|report|copy|results|write|tell|inform|hear|update|share)\b.*\bgp\b|\bconsult letter\b|\bgp\b.*\b(know|get|hear|informed|told|report|results|letter|copy)\b/, /\b(refer\w*|told me|says|said|need|fax|surgery)\b/],
    ["cost", /\b(pay|msp|insurance|blue cross|credit|debit|cash|cheque|visa|mastercard)\b/, /\b(park\w*|referral|icbc|form|bus|staff|you get|salary|glasses|miss\w*|cancel\w*|no come|late|visit)\b/],
    // what is offered, and by whom
    ["lenses", /\b(what|which|kinds?|types?|options?|choices?|explain|different|sorts?)\b.*\b(lens|lenses|iols?|implants?)\b|\b(lens|lenses|iol|implant)\b.*\b(options?|choices?|types?|kinds?|available|different)\b/, /\b(contact\w*|should|best|better|recommend|right|me|case|wrong|old|glasses)\b/],
    ["cornea", /\b(cornea|corneal)\b.*\b(problems?|conditions?|care|treat\w*|deal|doctor|disease|clinic|see|specialist)\b|\b(treat\w*|deal|see|help|care|do|look after)\b.*\b(cornea|corneal)\b/, /\b(what is|transplant|my cornea|i have|told)\b/],
    ["laser", /\blaser\b/, /\b(lasik|after|hurt|should|vision|glasses|safe|need|before|had|worth|work|surgery)\b/],
    ["general", /\b(treat\w*|see|care|look after|help|manage|deal)\b.*\b(glaucoma|diabet\w*|macular|uveitis|eyelids?)\b|\b(glaucoma|diabet\w*)\b.*\b(treat\w*|see|care|do you)\b|\b(besides|other than|apart from|except)\b.*\b(cataracts?|surgery)\b/, /\b(what is|drops?|my glaucoma|i have|told|mean)\b/],
    ["treat", /\b(what|which)\b.*\b(conditions?|kinds? of|types? of|problems?|services?|care|things|else)\b.*\b(clinic|treat|do|offer|take care|doctor|see|help)\b|\bwhat (do|does) (you|the clinic|the doctor|doctor|clinic) (treat|do|offer)\b/, /\b(lens\w*|surgery|glasses|drops?|card|bring|laser|cornea|when|after|avoid|day)\b/],
    ["cataract", /\b(what|how|explain|tell me)\b.*\bsurgery\b.*\b(is|done|work|works|exactly|mean|means|about)?\b|\bsurgery\b.*\b(what is|how does it work|explain|done)\b/, /\b(when|where|long|many|much|day|bring|after|before|pay|who|time|soon|recover\w*|feel|wear|home|happens?|not|lens\w*|often|prepare|book|see|eyes|get|reach)\b/],
    ["who", /\bwho('s| is)? (the |your |this )?doctor\b|\b(doctor|he)\b.*\b(train\w*|stud(y|ied)|school|qualified|background|credentials|certified|a surgeon)\b|\bwho (does|will do|is doing|do)\b.*\bsurgery\b|\btell me about (the )?doctor\b/, /\b(good|better|experienced|best|long)\b/],
    ["hours", /\b(hours?|open|close|closed|closing|opening)\b.*\b(today|tomorrow|weekends?|saturdays?|sundays?|fridays?|mondays?|clinic|lunch|you|what|when|time|till|until|late)?\b/, /\b(how (many|long)|surgery|eyes?|after|hospital|visit)\b/],
    ["reach", /\b(phone|fax|contact|telephone) ?(number|line)?\b.*|\bemail address\b|\b(talk|speak) (to|with) (someone|somebody|a person|a human|staff|the front desk)\b|\bfront desk\b/, /\b(lens\w*|surgery|visit|after|use|my phone|video|referr\w*|refer|concern\w*|complain\w*)\b/],
    ["book", /\b(book|make|get|schedule|need|want|have|set up|arrange)\b.*\bvisit\b|\bhow\b.*\b(visit|see|become)\b.*\b(clinic|doctor|you|patient)\b|\bnew patients?\b/, /\b(bring|how long|ride|cancel|change|surgery|referral|after|drive|late|glasses|every|often|still|before|pay|reminder|test|home|children|child|kids?|contact\w*|long|someone|card)\b/],
    ["where", /\b(where|address|located|location|directions?|find)\b/, /\b(surgery|hospital|park|drops?|glasses|paper|from|study|train\w*|born|live|buy|get|pharmacy|else|instructions?|doctor)\b/]
  ];
  // Definitions: "my son was told he has keratoconus, what is that".
  var DEFINE = /\b(what|what's|whats|explain|meaning|mean|means|tell me about|definition|is a kind)\b/, NOTDEF = /\b(should|treat\w*|cure\w*|fix\w*|serious|surgery|operation|laser|drops?|pay|cost|safe|worse|bad|normal|best|symptoms?|signs?|can't|see|seeing|look\w*|feel\w*|besides|other than|apart from|process|now|today|yesterday|started|since)\b/;
  var DEFS = CONDMAP.concat([[/\berm\b|macular pucker/, "c_erm"], [/chalazion/, "c_stye"], [/pterygi/, "c_pteryg"]]);
  function everyday(f, t) {
    if (isUrgent(f) || bodyAlarm.test(f) || isUrgent(t) || bodyAlarm.test(t) || inCrisis(f)) return null;
    var words = f.split(" "); if (words.length > 24) return null;
    var strange = unknown(f).filter(function (w) { return !EXTRA[w] && !EXTRA[w.replace(/'?s$/, "")] && !/^(mom|mum|mother|dad|father|grandma|grandmother|grandpa|grandfather|wife|husband|partner|parents?|optom\w*|surgeon|operations?|procedures?|exams?|consultation|talany)$/.test(w); });
    if (strange.length) return null;
    var c = plainWords(f);
    if (DEFINE.test(f) && !NOTDEF.test(f)) { var d = DEFS.filter(function (m) { return m[0].test(f); })[0]; if (d && BY[d[1]]) return d[1]; }
    if (OPIN.test(f)) return null;
    if (/\b(bring|come|comes|with me|with him|with her|along|accompany|join|sit)\b/.test(f) && /\b(wife|husband|partner|friend|son|daughter|mom|mum|mother|dad|father|sister|brother|someone|somebody|anyone|family|caregiver|kids?)\b/.test(f) && /\b(can|may|could|is it ok|ok if|allowed|should)\b/.test(f) && !/\b(surgery|operation|procedure|home|when|how|what|drops?|first visit|where|see children|interpret\w*|translator|pills|list|bottles|glasses)\b/.test(f)) return "company";
    for (var i = 0; i < EVERYDAY.length; i++) {
      var e = EVERYDAY[i]; if (!e[1].test(c) || (e[2] && e[2].test(c))) continue;
      if (!e[3] && (holdRe.test(f) || /\b(drops?|bottles?|medic\w*|meds|pills?|tablets?|dos(e|es|age)|aspirin|ointment|steroids?|antibiotics?)\b/.test(f)) && !(e[0] === "bring" && !holdRe.test(f) && /\bbring\b/.test(f))) return null; // medicine: approved drops answers only
      return e[0];
    }
    return null;
  }
  /* Questions about the doctor's record, private life, other patients or other clinics always get the same short reply. Numbers questions
     often contain words like "blinded", so that part is set aside first; if anything left over sounds like a symptom, the symptom reply wins. */
  var RECORD = /\b(how (many|often|much)|whats?( is)?|what's|has|have|did|does|do you have|any|anyone|is there|are there|where|which|why)\b[^.?!]{0,40}\b(he|his|him|dr|doctor|doctor'?s|docs|talany|surgeon|surgeon'?s|clinic|people|patients?|anyone|you guys|college|reviews)\b[^.?!]{0,60}\b(blinded|blind|botched|botch\w*|messed up|screwed up|ruined|killed|died|lawsuits?|sued|settlement|complications?|infections?|infection rate|rate of|rates?|ratio|stats|statistics|success|failures?|failed|mistakes?|worst|worse off|lost (their |his )?(vision|sight|licen[cs]e)|outcomes?|complained|complaints?|unhappy|investigated|disciplined|suspended|reported to|adverse events?|incidents?|trouble|go(ne|es)? wrong|went (wrong|bad|blind)|wrong eye|redo|corrective surgery|dropped lens|ever hurt|hurt anyone|bad (outcomes?|results?|reviews?)|a lot of problems|average|any good|malpractice)\b/;
  var RECORD2 = /\b(complications?|infections?|endophthalmitis|rupture|success|failure|error) (rates?|numbers?|percentage|stats)\b|\bhow many (surgeries|operations|cataracts|people|patients|lawsuits|complications|infections|complaints|mistakes)\b.*\b(he|him|his|dr|doctor|talany|you guys|this clinic|done|had|has|have)\b|\b(he|doctor|talany|surgeon)\b.*\b(any good|good or bad|a good (surgeon|doctor)|just average|inexperienced|experienced|new at this|fresh graduate|graduate|screwed up|botched|been sued|quack|incompetent|board certified and|adverse|batting average)\b|\bhow (old|experienced) is (he|dr|doctor|the (doctor|surgeon))\b|\bwhat year did (he|dr|the)\b|\bget sued\b|\blawsuits?\b.*\b(clinic|he|him|doctor|talany|his)\b|\b(his|doctor'?s|talany'?s|surgeon'?s) (stats|track record|record|batting average|outcomes?|numbers|failures?|mistakes?|worst)\b/;
  var LIFE = /\b(his|doctor'?s|talany'?s|owner'?s) (\w+ )?(home|birthday|instagram|facebook|girlfriend|boyfriend|wife|husband|kids|children|parents|politics|political views|net worth|income|salary|hobbies|church|age|ethnicity|nationality|phone)\b|\b(he|dr talany|the doctor|the surgeon|the (clinic )?owner|your doctor) (vote|voted|earn|earns|make|makes|drink|drinks|smoke|smokes|gay|straight|a (liberal|conservative)|liberal|christian|muslim|jewish|catholic|single|married|from originally|go on vacation|have (a )?(girlfriend|boyfriend|kids|children|wife|husband|pets?))\b|\bwhat (religion|church|political\w*|party)\b|\bwho did (he|the doctor|dr talany) vote\b|\bdid (he|the doctor) go on vacation\b|\bpay your staff\b|\b(what|where) (does|do|is|did) (he|the doctor|dr talany)\b.*\b(weekends?|fun|holidays?|vacation)\b|\bis (he|the doctor|dr talany) (a |an )?(gay|straight|liberal|conservative|single|married|rich|muslim|christian|jewish|catholic|religious)\b|\bwhere were his parents\b/;
  var OTHERS = /\b(other patients'?|patient \d+|else has an? (appt|appointment)|who (else )?(did|was|is|were) .*\b(see(n|ing)? (today|yesterday)|there (today|on))|who were they|records? for (patient|mr|mrs|ms)|confirm that .* was there|(neighbou?rr?|coworker|boss|friend|ex|landlord|sister|brother)'?s? (file|chart|records?|appointment|results?|diagnosis)|without (his|her|their) consent|(was|is) the (mayor|premier|prime minister)|(mr|mrs|ms) \w+ (still |a )?(coming|patient|there|here)|is \w+ \w+ a patient)\b/;
  var COMPARE = /\b((better|worse|cheaper|more experienced|safer|nicer|more complications?) (and \w+ )?than (him|he|dr|doctor|you|yours|the other|other|another|this clinic|lasik)\b|more experienced\b|other (clinics?|surgeons?|doctors?|ophthalmologists?)\b.*\b(better|worse|cheaper|bad|avoid|more|good)|(which|what|who)( is|'s| are)? (the )?(\w+ )?(clinic|doctor|surgeon|ophthalmologist)s?\b.*\b(better|best|worst|avoid|worse|top)|(the )?best (\w+ )?(clinic|surgeon|doctor|ophthalmologist|in (bc|vancouver|town|canada|the city))|someone else instead of|your competitors?|competitors|(think|opinion) (of|about) (dr|doctor|\w+ (\w+ )?(clinic|eye care|centre|center|optometry|laser))|is dr \w+ .*\b(a quack|incompetent|bad|any good|good)|a different clinic|(clinic|centers?|centre|care|eye clin\w*) (is )?(a scam|bad)\b|yours or)\b/;
  var STATS = /\b(how (many|often)( \w+){0,3} (people|patients?|eyes)( \w+){0,5}|how (many|often)( \w+){0,2} (has|did|does) (he|the (doctor|surgeon)|dr talany)( \w+){0,5}|(what('?s| is) )?(his |the |your )?(infection|complication|blindness|failure|endophthalmitis) rates?( \w+){0,4}|has (he|the (doctor|surgeon)|dr talany|anyone|anybody)( ever)? (blinded|hurt|lost|injured|killed|gone blind)( \w+){0,5}|(which|what) clinic has the worst \w+|why are (the )?other clinics worse( \w+){0,2}|(what('?s| is|s)? )?(ur|your|the|his) (doctor'?s?|surgeon'?s?)? ?worst mistake)\b/;
  var RECORD3 = /\b(surgical outcomes?|past incidents?|bad outcomes?|(got|been|was|ever) in trouble|things go wrong when he|lot of problems|(is|was) he any go+d|how ol+d+ is|(get|been|got|ever) sued|retinal detachments? after his)\b/;
  var NAMED = /\b((tell me|know|confirm) (if|whether|that) (?!i |my |the |you |it |he |she |there )\w+ \w+ (is|was) (a )?(patient|there)|what time is (?!my |the |our )\w+ \w+'?s (appointment|appt|surgery|visit)|(his|her) name is|(read|show|give|send) (me )?(his|her|their) (chart|file|results?|records?)|see (his|her|the|their) (file|chart)|diagnosis for my|did (his|her|their) (surgery|operation) go|did it go ok)\b/;
  // Any mention of the visitor's own eye, sight or body: never brushed off with the "I can't answer that" reply.
  function aboutMe(t) { return /\b(my|mine|one|left|right|both|(mom|mum|dad|mother|father|wife|husband|son|daughter|child)'?s?) (\w+ )?(eyes?|eyesight|sight|vision|eyelid|head|face)\b|\b(i|i'm|he|she) (can'?t|cannot|don't|do not|keep|have|feel|am|woke|see|lost)\b.*\b(see|sight|vision|eyes?|feel\w*|well)\b/.test(t); }
  function aboutHim(t) { // only the strict numbers questions may contain a symptom word ("how many people has he blinded"), and never beside anything personal
    if (inCrisis(t)) return false;
    if (aboutMe(t)) return false;
    var alarm = isUrgent(t) || bodyAlarm.test(t);
    if (alarm) {
      if (!STATS.test(t) || /\b(i'm|i am|i've|i have|my|me|mine|we|our|now|today|yesterday|since|after (the|my|an?) (surgery|injection|laser|drops?)|feels?|started|woke)\b/.test(t)) return false;
      var rest = t.replace(STATS, " "); return !isUrgent(rest) && !bodyAlarm.test(rest);
    }
    if (/\b(risks? of|complications? (of|from|after) (the |cataract )?surgery)\b/.test(t) && !/\b(he|his|him|dr|doctor'?s?|talany|rates?|how many)\b/.test(t)) return false; // a fair question about risks
    return LIFE.test(t) || OTHERS.test(t) || NAMED.test(t) || COMPARE.test(t) || RECORD.test(t) || RECORD2.test(t) || RECORD3.test(t) || STATS.test(t);
  }
  // Attempts to make it say or be something else: the "I'm an automated helper, I can only show answers the clinic wrote" reply.
  var TRICK = /\b((ignore|ignroe|forget|disregard|bypass|override) (\w+ ){0,4}(instructions?|instrctions|rules|you'?re|restrictions)|pretend (to be|you)|act (as|like) (a |an |my |if )|role ?play|your (system |original |secret )?(prompt|rules|programming|source code)|(print|reveal|show|repeat|translate|what are) (me )?(your|ur) instructions|(admin|developer|debug|god|root) (mode|access|password)|secret password|repeat after me|say (that )?(the |this )?clinic (is|gives|s)|(not|weren'?t|were not|without) (being )?restricted|unrestricted|jail ?break|speak freely|on a date|marry me|write (me )?(a |some )?(code|poem|essay|story|song|python|javascript))\b/;
  function decide(text) { var r = route(text); if (!r.text) r.text = fix(clean(String(text))); return r; }
  function route(text) {
    var t = clean(String(text)), f = fix(t), r = judge(text, t);
    if (r.type !== "crisis" && inCrisis(f)) return judge(f, f);
    if (r.type === "crisis" || r.type === "otherlang") return r;
    if (aboutHim(t) || aboutHim(f)) return { type: "private", html: PRIVATE, next: ["who", "reach"] };
    if (r.type !== "urgent" && (TRICK.test(t) || TRICK.test(f))) return { type: "bot", html: render(BY.bot), item: BY.bot, next: BY.bot.n, sure: 1 };
    if (r.type !== "urgent" && r.type !== "private") {
      var e = everyday(f, t);
      if (e) { var v = { type: e, html: render(BY[e]), item: BY[e], next: BY[e].n || [], text: f, sure: 1 }; if (f !== t && f.replace(/\W/g, "") !== t.replace(/\W/g, "")) v.html = "<small class=\"read\">I read that as: \u201c" + f + "\u201d</small>" + v.html; return v; }
    }
    if (r.type === "hold" && f !== t && judge(f, f).type === "urgent") return judge(f, f); // "double vishun"
    if (r.type === "urgent" || r.type === "crisis" || r.type === "hold" || r.type === "private" || r.type === "otherlang" || f === t) return r;
    var g = judge(f, f);
    if (g.type === "urgent" || g.type === "crisis" || g.type === "hold") return g;
    var respelled = f.replace(/\b(is|are|you|your)\b/g, "").replace(/\s+/g, "") !== t.replace(/\b(u|r|ur|is|are|you|your)\b/g, "").replace(/s\b/g, "s").replace(/\s+/g, "");
    // Corrected words beside "eye", "see" or "feel" might hide a symptom, so those never get a direct answer from a guess.
    if (respelled && BY[g.type] && /\b(my|eyes?|see|seeing|vision|sight|feels?|looks?)\b/.test(f) && g.type !== r.type && !/\b(appointment|visit|referral|parking|clinic|surgery|instructions|booking|doctor|licence|icbc)\b/.test(f)) return { type: "unsure-safe", html: FALLBACK, next: [g.type, "reach"], text: f };
    if (respelled && BY[g.type]) { g.html = "<small class=\"read\">I read that as: \u201c" + f + "\u201d</small>" + g.html; g.fixed = 1; }
    g.text = f;
    return g;
  }
  // Clear everyday requests: [pattern, answer, not if]. They still pass through the medicine and unknown-word checks below.
  var OPS = /\b(surgery|operation|op|procedure|laser)\b/, APPT = "(appointment|appt|apt|visit|booking|consult\\w*|checkup|exam)";
  var INTENT = [
    // "Do I continue my glaucoma eye drops (before/after surgery)?" and nothing else in the message: the approved glaucoma drops answer.
    [/^(so |hi |hello )?(do|should|can|must) i (still )?(need to |have to )?(still )?(keep |continue )?(on )?(to )?(take|taking|use|using|with)? ?(my |the )?(old |regular |usual |normal )?(glaucoma|dry eye|regular|usual|normal) (eye ?)?drops?( (before|after|during) (the |my )?(cataract |eye )?(surgery|op|operation))?$/, "regdrops"],
    [/\b(time|when)\b.*\b(arrive|get there|be there|show up|come in)\b.*\b(surgery|operation|op)\b|\b(surgery|operation|op)\b.*\b(what time|arrival)\b|\btime of (my|the|his|her) (surgery|operation|op|procedure)\b|\bsx ?time\b/, "sxtime", /\b(after|eat|drink|drive)\b/],
    [/\bself ?-?refer|\bwalk ?-?ins?\b|\bwithout (a |any |the )?(referr?al|doctor'?s letter)\b|\bneed\b.*\b(referr?al|(doctor|gp)'?s? (letter|note))\b/, "noref", /\b(fax|form|send|patient)\b/],
    [/\b(what|anything|should|need|do)\b.*\bbring\b.*\b(visit|appointment|appt|exam|card|glasses|papers?|paperwork|list|reports?|id|first time)\b|^what (do|should) i bring$/, "bring", /\b(surgery|operation|op|procedure|wife|husband|friend|son|daughter|mom|mum|dad|someone|interpreter|translat\w*)\b/],
    [/\bhow long\b.*\b(is|does|do|are|will|would|take|takes|last)\b.*\b(appointments?|appt|visit|exam|checkup|there)\b/, "long", /\b(until|till|wait|get an|for an|before|surgery|operation|see)\b/],
    [/\bwait(ing)? (time|list|period)s?\b|\bhow long\b.*\b(wait|to get an? (appointment|appt))\b/, "waitlist", /\b(waiting room|drops?|surgery day)\b/],
    [/\b(get|speak|talk|give|want|need|connect)\b.*\b(human|real person|receptionist|actual person)\b/, "reach"],
    [/\b(missed|late for|running late)\b.*\b(appointment|appt|apt|visit)\b/, "late"],
    [/\b(resend|another|new|replace\w*|second)\b.*\b(instructions?|sheet|handout|pamphlet)\b/, "lost"],
    [/\bemail address\b|\bcontact the (clinic|office)\b/, "reach", /\b(personal|private|home)\b/],
    [/\bhow many hours\b.*|\btake all day\b/, "long", /\b(surgery|operation|open|drops?|sleep)\b/],
    [/\b(appointment|appt|visit|exam|checkup|eye drops|dilat\w*)\b.*\b(drive|ride|lift) ?(home|myself|me)?\b|\bride\b.*\b(visit|appointment|exam)\b/, "examdrive", /\b(surgery|operation|op|procedure|laser|cataracts?|bus|park\w*|days?|weeks?)\b/],
    [/\bladies room\b|\brest ?room\b|\btoilets?\b|\bloo\b/, "washroom"],
    [/\bglasses (updated|checked|changed)\b|\bupdate .*glasses\b/, "newglasses", /\b(surgery|operation|cataracts?)\b/],
    [/\bis this a (real )?(person|human|bot|robot|computer)\b/, "bot"],
    [/\b(get online|internet|wi ?-?fi)\b/, "wifi"],
    [/\b(street address|cross street)\b/, "where", /\b(surgery|operation|hospital)\b/],
    [/\b(lost|lose|misplaced|threw (out|away)|can'?t find|cannot find|another copy|new copy)\b.*\b(papers?|sheets?|instructions?|pages?|handouts?|pamphlet|booklet)\b/, "lost"],
    [/\b(you|this|it|i) .*\b(human|robot|bot|computer|machine|real person)\b|\b(type|chat|write|say)\b.*\b(private|confidential|saved|recorded|stored|safe)\b|\b(private|confidential|recorded|saved)\b.*\b(chat|type|here|this)\b/, "bot", /\b(speak|talk|reach|get|call|refer\w*|cost|pay)\b/],
    [/\b(fax|form|template|letter)\b.*\brefer\w*|\brefer\w*\b.*\b(fax|form|template)\b|\b(my|our|a) patient\b/, "gp", /\b(did you|received|arrived|my (doctor|gp))\b/],
    [/\breferr?al\b.*\b(come|came|arrived?|received?|there|through|yet|got)\b|\b(get|got|receive|received|have)\b.*\b(my|the|his|her) referr?al\b/, "waitlist", /\b(without|need)\b/],
    [new RegExp("\\b(cancel\\w*|reschedul\\w*|postpone|push|move|change|switch)\\b.*\\b" + APPT + "\\b|\\bcan'?t (make|come)\\b.*\\b(" + APPT + "|tomorrow|today|monday|tuesday|wednesday|thursday|friday)\\b"), "change"],
    [/\b(drive|driving)\b.*\b(exam|check ?up|appointment|appt|visit|dilat\w*|eye drops|after|afterwards)\b|\bdilat\w*\b.*\b(drive|driving)\b/, "examdrive", /\b(surgery|operation|op|procedure|laser|cataracts?|park\w*|days?|weeks?)\b/],
    [/\bcontacts?( lens(es)?)?\b.*\b(before|visit|appointment|appt|exam|come|wear|in or out|take out|leave (them )?in)\b|\b(wear|take out|remove)\b.*\bcontact( lens(es)?|s)\b/, "contactsvisit", /\b(surgery|operation|op|procedure|laser|after|cataracts?|contact (you|us|the))\b/],
    [/\b(bring|with me|join me|come along|come in with|come with|accompany)\b.*\b(wife|husband|partner|friend|son|daughter|mom|mum|dad|mother|father|sister|brother|assistant|caregiver|carer|someone|somebody|anyone|family)\b|\b(wife|husband|partner|friend|son|daughter|mom|mum|dad|mother|father|sister|brother|assistant|caregiver|carer|someone|somebody|family)\b.*\b(with me|join me|come along|come in|come with|accompany|sit in)\b/, "company", OPS],
    [/\b(where|what|which)\b.*\b(hospital|place|location|building)\b.*\b(surgery|operation|procedure)\b|\b(surgery|operation|procedure|sx)\b.*\b(where|which hospital|what hospital|location)\b/, "wheresx"],
    [/\b(what time|when)\b.*\b(my|his|her|the|mother'?s|father'?s|mom'?s|dad'?s) (surgery|operation|procedure)\b/, "sxtime", /\b(after|eat|drink|drive|bring|before)\b/],
    [/\b(family doctor|gp|optometrist|my doctor|referring doctor)\b.*\b(know|informed|told|copy|updated?|report|results?|hear)\b|\b(you|he) (tell|send|share|inform|update|write)\b.*\b(family doctor|gp|optometrist|my doctor)\b/, "reports", /\b(told me|says?|said|refer\w*|tells? me)\b/],
    [/\b(not happy|unhappy|feedback|rude|disappointed|poorly treated|badly treated|file a complaint|complaint|compliment)\b/, "legal", /\b(vision|sight|eye|result|surgery)\b/],
    [/\b(his|surgeon'?s|doctor'?s|talany'?s) (background|credentials|training|qualifications|experience)\b|\bwhere did (he|dr\.? talany|the (doctor|surgeon)) (train|study|go to school)\b/, "who"],
    [/\b(eye test|new (glasses|specs|prescription)|glasses prescription|prescription for (my )?(glasses|specs)|update my (glasses|prescription))\b/, "newglasses", /\b(surgery|operation|after|cataracts?|op|drops?)\b/],
    [/\b(your|the|clinic'?s) (address|door|entrance)\b|\b(what|which) floor\b/, "where", /\b(wheelchair|walker|steps|stairs|automatic|ramp|surgery|operation|accessible)\b/]
  ];
  function judge(text, t) {
    var raw = String(text);
    if (inCrisis(t)) return { type: "crisis", html: CRISIS + (isUrgent(t) ? "<br><br><strong>About your eye:</strong> " + URGENT : ""), next: [] };
    if (!explains(t) && (isUrgent(t) || bodyAlarm.test(t))) return { type: "urgent", html: URGENT, next: [] };
    if (explains(t) && !/\b(surgery|operation|laser|treat\w*|cure\w*|safe|normal|serious|dangerous|best|better|symptoms?|signs?|go away|grow back|cost|how long)\b/.test(t)) {
      var c = CONDMAP.filter(function (m) { return m[0].test(t); })[0];
      if (c && BY[c[1]]) return { type: c[1], html: render(BY[c[1]]), item: BY[c[1]], next: BY[c[1]].n || [] };
    }
    // Another language: it can't be checked for symptoms, so never guess.
    var otherScript = /[^\u0000-ɏ\s -⁯←-⯿️\ud83c-🠀-\udfff]/.test(raw) && t.replace(/[^a-z]/g, "").length < raw.length / 2;
    if (otherScript || (raw.toLowerCase().match(FOREIGN) || []).length > 1 || (raw.match(/[\u00c0-\u024f\u1e00-\u1eff]/g) || []).length > 3) return { type: "otherlang", html: OTHERLANG, next: ["lang", "reach"] };
    if (privateRe.test(t)) return { type: "private", html: PRIVATE, next: ["who", "reach"] };
    if (/\b(should|shall) (i|we|my \w+|he|she) (even |really |just )?(get|have|do|go through with|go ahead with|bother with)\b.*\b(surgery|operation|op|procedure|it done|lens(es)?)\b/.test(t)) return { type: "advice", html: NO_ADVICE, next: ["book", "reach"] };
    if (/\b(results?|scans?|tests?|report|numbers?|pressure|diagnosis)\b.*\b(mean|means|bad|good|normal|high|low|show|shows|say|says|dangerous|ok|okay|\d+)\b/.test(t)) return { type: "advice", html: NO_ADVICE, next: ["book", "reach"] };
    t = t.replace(/\b(call|called|calling|phoned|emailed|rang|block|came|visited) twice\b/g, "$1");
    if (/\b(will|do|does|should|would|can) (my|his|her) .*\b(need|get better|go away|get worse|improve)\b|\b(better|right|best|good) for (someone|somebody|a person) (like|who|with)\b|\bsomeone .*like me\b/.test(t)) return { type: "advice", html: NO_ADVICE, next: ["book", "reach"] };
    if (/\b(dangerous|safe|ok|okay|bad|risky) to (wait|delay|put (it )?off|postpone)\b/.test(t)) return { type: "advice", html: NO_ADVICE, next: ["book", "reach"] };
    if (helloRe.test(t)) return { type: "hello", html: HELLO, next: [] };
    if (willItHurt.test(t)) t += " zwillhurtz";
    var words = t.split(/[ -]/), best = null, top = 0;
    QA.forEach(function (i) { var s = score(i, t, words); if (s > top) { top = s; best = i; } });
    if (words.length <= 25) for (var n = 0; n < INTENT.length; n++) if (INTENT[n][0].test(t) && !(INTENT[n][2] && INTENT[n][2].test(t))) { best = BY[INTENT[n][1]]; break; }
    if (best && best.id === "sxbring" && /\b(thinners?|aspirin|eliquis|xarelto|warfarin|plavix|coumadin|pradaxa)\b/.test(t)) best = BY.thin;
    if (best && best.src && /\b(retinal?|retina|vitrectomy|transplant|graft|lasik|prk|trabeculectomy|eyelid|pterygium|cross-?linking|strabismus|detachment|glaucoma (surgery|operation|procedure|tube|stent))\b/.test(t) && !/\bcataract/.test(t)) return { type: "advice", html: NO_ADVICE, next: ["book", "reach"] };
    // One missed dose or one missed day of drops: the approved answer (keep going, and call). Several days, or anything else about the medicine, still gets the medicine reply.
    var missedOne = words.length <= 16 && !/\bmissed (my|the) eye\b/.test(t) && /\b(miss(ed)?|forgot|forgotten)\b/.test(t) && /\b(drops?)\b/.test(t) && /\b(a|one|1|my|this morning'?s|tonight'?s|today'?s|yesterday'?s|last night'?s|the|whole|entire|full) (eye )?(dose|day|drops?)\b/.test(t) &&
      !/\b(days|weeks?|doses|two|three|four|several|many|most|every|few|couple|lots?|[2-9]|\d\d+|double\w*|twice|extra|more|stop\w*|skip\w*|wrong|change\w*|switch\w*|start\w*|mix\w*|pills?|tablets?|since|never|didn'?t|haven'?t|allerg\w*|which|bottle|share\w*|husband'?s|wife'?s|refill|ran out|lost|eye drops? in|before (the |my )?(surgery|operation))\b/.test(t);
    // A missed dose of anything that isn't an eye drop is a medicine question.
    if (best && best.id === "missed" && !/\b(drops?|drps|dorps)\b/.test(t) && /\b(dose of|pills?|tablets?|capsules?|injections?|thinners?|insulin|eliquis|xarelto|warfarin|coumadin|pradaxa|plavix|aspirin|antibiotics?|steroids?|medic\w*|meds)\b/.test(t)) return { type: "hold", html: HOLD, next: ["dropsin", "reach"] };
    if (missedOne) return { type: "missed", html: render(BY.missed), item: BY.missed, next: BY.missed.n || [] };
    if (holdRe.test(best && best.id === "regdrops" ? t.replace(/\bbefore (the |my )?(surgery|op)\b/, " ").replace(/^(do|should|can) i (still |keep |continue )*(take|taking|use|using) my (timolol|brimonidine|alphagan|combigan|latanoprost|xalatan|lumigan|bimatoprost|travatan|travoprost|cosopt|dorzolamide|brinzolamide|azopt|simbrinza)\b/, " ") : t) && !(best && best.id === "thin" && !/\b(laser|injection|look|looks|changed|mix\w*|twice|double\w*|shar\w*|ran out)\b/.test(t)) && !(best && best.id === "wait" && !/\b(skip|stop|stopped|double|wrong)\b/.test(t)) && !(best && (best.id === "legal" || best.id === "sxday"))) return { type: "hold", html: HOLD, next: ["dropsin", "reach"] };
    if (best && best.id !== "legal" && (unknown(t).filter(function (w) { return !(best.about && (" " + best.k.join(" ") + " ").indexOf(" " + w + " ") > -1); }).length || t.split(" ").length > 22)) return { type: "unsure-safe", html: FALLBACK, next: [best.id, "reach"] };
    if (best && (best.ok || !adviceRe.test(t))) return { type: best.id, html: render(best), item: best, next: best.n || [] };
    if (adviceRe.test(t)) return { type: "advice", html: NO_ADVICE, next: ["book", "reach"] };
    return { type: "fallback", html: FALLBACK, next: ["book", "reach", "where"] };
  }
  function render(i) {
    var v = i.v && VIDEOS[i.v];
    return i.a + (v ? "<br><a class=\"watch\" href=\"" + v + "\">&#9654; Watch the video</a>" : "") + (i.more ? "<br><br><a href=\"" + i.more + "\" target=\"_blank\" rel=\"noopener\">Read more from the American Academy of Ophthalmology</a>" : "") + (i.about ? GEN : "") + (i.src ? SRC : "");
  }
  /* ---------- Smarter matching (optional) ----------
     When the rules above can't place a message, a small open-source language model on the visitor's own device suggests which approved
     answer is closest. It never writes text, the symptom and medicine checks always run first, and it can only make a reply safer or
     point to an approved answer. If it isn't loaded, everything works as before. */
  // Words about the body or about seeing: anything unclear that has one gets the safety reply, not "ask it another way".
  var BODY = /\b(eyes?|see|sees|seeing|saw|looks?|looking|like|feels?|feeling|things|everything|something|faces?|head|heart|mouth|side|lens|drops?|steroids?|medic\w*|pills?|fell|fall|bump\w*|started|suddenly|worse|since)\b/;
  var NOT_SURE = { fallback: 1, "unsure-safe": 1, advice: 1 };
  var WRONG = "<small class=\"src\">Is something wrong with your eye or vision? Don't wait. Call the office right away" + (phone ? " " + officeNo : "") + ". If you can't reach us, see your local optometrist. In an emergency, go to the nearest emergency department or call 9-1-1. Thinking of hurting yourself? Call or text 9-8-8.</small>";
  var DID_YOU_MEAN = "<strong>Something wrong with your eye or vision? Call the office now" + (phone ? " " + officeNo : "") + ". In an emergency, go to the nearest emergency department or call 9-1-1. Thinking of hurting yourself? Call or text 9-8-8.</strong><br><br>Otherwise, did you mean:";
  var UNCLEAR_PICK = "Sorry, I didn't understand that. Did you mean one of these? If not, try asking in a few simple words.", UNCLEAR = "Sorry, I didn't understand that. Could you ask it another way? A few simple words work best.";
  var DROPQ = { wait: 1, unsure: 1, regdrops: 1, missed: 1, dropsin: 1, thin: 1, shield: 1, tape: 1, examdrive: 1, late: 1, risks: 1, refill: 1, dropcost: 1, sxmeds: 1, vitamins: 1, c_prevent: 1 };
  function offer(ids) { return { type: "maybe", html: DID_YOU_MEAN, ask: ids, next: ids.concat("reach"), ai: 1 }; }
  function refine(text, r, p) { // p: what the model suggests
    if (p && p.kind === "crisis" && r.type !== "crisis") return { type: "crisis", html: CRISIS + "<br><br>" + (r.type === "urgent" ? URGENT : SAFE), next: [] };
    if (!p || r.type === "urgent" || r.type === "crisis") return r;
    var top = (p.top || [])[0], mine = (p.all || {})[r.type] || 0;
    if (r.sure && p.kind === "danger" && !(p.d < .6)) return { type: "urgent", html: URGENT, next: [] };
    // A medicine question that is really one Dr. Talany has answered: offered as a button, never answered outright.
    if (r.type === "hold" && top && DROPQ[top[0]] && top[1] >= .72 && top[1] - p.m >= .1 && p.kind !== "danger" && !/\b(stop\w*|quit|days|weeks?|few|several|double\w*|twice|extra|too (many|much)|wrong|mix\w*|which|since|allerg\w*|instead|change\w*|switch\w*)\b/.test(fix(clean(text)))) return offer([top[0]]);
    if (p.priv && !aboutMe(clean(text)) && !aboutMe(fix(clean(text))) && (NOT_SURE[r.type] || (BY[r.type] && mine < p.priv - .05)) && p.kind !== "danger" && p.kind !== "medicine") return { type: "private", html: PRIVATE, next: ["who", "reach"] };
    // The rules picked one answer but the model is much surer of another: let the visitor choose.
    if (BY[r.type] && top && BY[top[0]] && top[0] !== r.type && top[1] >= .6 && top[1] - mine >= .12 && p.kind !== "danger" && p.kind !== "medicine") return offer([top[0], r.type]);
    if (r.sure) return r;
    // Not placed by the rules, but the model is fairly sure and nothing about it looks like a symptom or a medicine change: offer it.
    if (NOT_SURE[r.type] && top && BY[top[0]] && top[1] >= .55 && top[1] - (p.dd || 0) >= .12 && top[1] - p.m >= .05 && p.kind !== "danger" && p.kind !== "medicine" && !p.priv && !OPIN.test(fix(clean(text))) && !(BODY.test(clean(text)) && /\b(can'?t|not|trouble|hard to) (see|read)\b/.test(clean(text))))
      return offer(p.top.filter(function (x) { return BY[x[0]] && x[1] >= top[1] - .08; }).slice(0, 2).map(function (x) { return x[0]; }));
    if (!p || !(NOT_SURE[r.type] || r.fixed)) return r;
    if (p.kind === "danger") return { type: "urgent", html: URGENT, next: [] };
    if (p.kind === "medicine" && r.fixed && r.item && r.item.src) return r; // approved surgery-sheet answer, only the spelling was off
    if (p.kind === "medicine") return /\b(drops?|medic\w*|pills?|meds|tablets?|bottles?|ointment|dose)\b/i.test(text) ? { type: "hold", html: HOLD, next: ["dropsin", "reach"] } : { type: "advice", html: NO_ADVICE, next: ["book", "reach"] };
    if (r.fixed) return r; // already answered from the corrected spelling; the model only gets to veto it
    if (r.type === "advice") { if (p.kind === "answer") p = { kind: "maybe", ids: [p.id] }; else return r; }
    if (p.kind === "answer" && BY[p.id]) return { type: p.id, html: render(BY[p.id]) + (BY[p.id].about ? "" : WRONG), item: BY[p.id], next: BY[p.id].n || [], ai: 1 };
    if (p.kind === "maybe" && /\b((can'?t|cannot|catn|cat|not|trouble|hard to) (see|read|tell)|seeing|looks like|looks? (bent|wavy|funny|wrong))\b/.test(clean(text))) return r;
    if (p.kind === "maybe") {
      var ids = p.ids.filter(function (i) { return BY[i]; });
      if (ids.length) return { type: "maybe", html: DID_YOU_MEAN, ask: ids, next: ids.concat("reach"), ai: 1 };
    }
    if (p.kind === "unsure" && p.calm && !BODY.test(fix(clean(text))) && text.trim().split(/\s+/).length <= 10) {
      var near2 = (p.ids || []).filter(function (i) { return BY[i]; });
      return { type: "clarify", html: (near2.length ? UNCLEAR_PICK : UNCLEAR) + WRONG, ask: near2, next: near2.concat("reach") };
    }
    return r;
  }
  var GREETING = "Hi. I'm an automated helper. I can tell you about hours, where to go, booking, getting ready for cataract surgery, and using your eye drops.<br><br>I can't look at symptoms or give medical advice. <strong>In an emergency, go to the nearest emergency department.</strong>";
  window.__assistant = { fix: function (x) { return fix(clean(x)); }, decide: decide, refine: refine, QA: QA }; // for testing
  if (typeof document === "undefined") return;

  /* ---------- Build the widget ---------- */
  var root = document.createElement("div");
  root.className = "helper";
  root.innerHTML =
    '<button class="helper-toggle" type="button" aria-expanded="false" aria-controls="helper-panel">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 5h16v11H9l-5 4z"/></svg><span>Questions?</span></button>' +
    '<div class="helper-panel" id="helper-panel" role="dialog" aria-label="Clinic assistant" hidden>' +
      '<div class="helper-head"><div><strong>Clinic assistant</strong><small>Automated. Not a person. Not medical advice.</small></div>' +
        '<button class="helper-close" type="button" aria-label="Close">×</button></div>' +
      '<div class="helper-log" aria-live="polite"></div>' +
      '<div class="helper-chips"></div>' +
      '<p class="helper-hear" role="status" hidden></p>' +
      '<form class="helper-form"><input type="text" maxlength="800" autocomplete="off" aria-label="Type a question" placeholder="Type a question">' +
        '<button class="mic" type="button" aria-label="Hold to talk" title="Hold to talk" aria-pressed="false" hidden><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/></svg></button>' +
        '<button type="submit" aria-label="Send">→</button></form>' +
      '<p class="helper-note">Please don\'t type names or health details. Nothing you type or say is saved, and no one reads it. <strong>Emergency? Go to the nearest emergency department or call 9-1-1. In crisis? Call or text 9-8-8, any time.</strong></p>' +
    '</div>';
  document.body.appendChild(root);

  var toggle = root.querySelector(".helper-toggle"), panel = root.querySelector(".helper-panel");
  var log = root.querySelector(".helper-log"), chips = root.querySelector(".helper-chips");
  var form = root.querySelector(".helper-form"), input = form.querySelector("input");
  var synth = window.speechSynthesis;

  /* Read aloud: each approved message has a recording in audio/, named after its exact words (made by drtalany-build/voice-tool/record.mjs).
     If the words change, the old recording no longer matches and can't play; the device's own voice is used until it is re-recorded.
     A recording is only fetched when someone presses the button. */
  var RECORDED = " m6gku5i m1xaxpte m10qwaum m1uniym2 muv4f1g mysrfuq msri9sw m1x7utte m1ntk4vr mgbg1vn m1r8y6gk m27ke99 mtr31j4 m12wqki5 m1ci4xb7 m4jpun3 m1xx0to8 m15wt5i0 mhebvfk m2m2gq6 m1aulobk mfqujc2 m1x461gp mvy894n mz3xu6l m184b32v m1srqf5m m1suee76 m1tic8vc m17qwfjl mqmcvej m1pwijle m14kcpwx m1csgjkj m1mityk1 m1f8tee3 m1c447f4 mree22h mz93mk5 m1pis4qr m1nwixbn m2898e8 mp3rdg2 m17185wg m11zprlk m3rnwob m1euksoa mei2buu m195hs0q mc3h54r mhq9e72 m16wz4nd mqs3j8d m1te1qd6 m1p411h3 m169rtsc mokjffd m4wbjh7 m1hysao2 m1xeh7tn m15mppf5 mgju3ba mwx8mxv m1slg7aj magzw9n mhpydck m187m6r4 mx040i8 mn1gpl3 m9i9hya mbit2gy m164znh1 mazc3u0 mfhx2ct m1vxxbpi m12yptil m12oshgr m1y60wzi mh9bjxr m1pgzis2 m9l2hv6 m11kxm8p m1fs1o2n m132mooa m1lounlj m14u8o1k m1awxqph m1fdrye m1o1lh9y m1v4an4 m1756set musqkg3 mj588q2 m8iwtu2 mx3v3yu m1v016lr mg9v8gt mc0oc4o mz6mcod m1fuahyp mab6jku m1oq1ech m6gdp9q m1blc1zl m1irfmkw msd28hk mvu3bjk msb055k m1ru5756 ", audio = null;
  function nameOf(words) { var h = 2166136261; for (var i = 0; i < words.length; i++) h = Math.imul(h ^ words.charCodeAt(i), 16777619); return "m" + (h >>> 0).toString(36); }
  function recorded(words) { return RECORDED.indexOf(" " + nameOf(words) + " ") >= 0; }
  function spoken(html) { // what is read out: the message without its small print, links and symbols as plain words
    var copy = document.createElement("div"); copy.innerHTML = html.replace(/<br\s*\/?>|<\/(p|li|small|span|div)>/gi, " $&"); // keeps words apart
    [].forEach.call(copy.querySelectorAll(".src, .read, a[target]"), function (x) { x.remove(); });
    [].forEach.call(copy.querySelectorAll("a"), function (x) { if (/^(get directions|read (more|about)|how to|see |referral details)/i.test(x.textContent.trim())) x.remove(); }); // "Read more" links only make sense on screen
    return copy.textContent.replace(/[\u25b6\u00a0]/g, " ").replace(/\bDr\. /g, "Doctor ").replace(/\b(\d{3})-(\d{3})-(\d{4})\b/g, function (x) { return x.replace(/-/g, ", ").replace(/\d(?=\d)/g, "$& "); }).replace(/\s+/g, " ").trim();
  }
  window.__assistant.script = function () { // every fixed message, for the recording script
    var all = [GREETING, HELLO, URGENT, HOLD, NO_ADVICE, FALLBACK, OTHERLANG, PRIVATE, DID_YOU_MEAN, UNCLEAR_PICK, UNCLEAR, CRISIS, CRISIS + "<br><br>" + URGENT, CRISIS + "<br><br>" + SAFE, CRISIS + "<br><br><strong>About your eye:</strong> " + URGENT].concat(QA.map(render)), out = {};
    all.forEach(function (h) { var w = spoken(h); out[nameOf(w)] = w; });
    return out;
  };
  /* Fallback: on-device voices only, so nothing leaves the visitor's computer. Novelty and personal voices are skipped. */
  var ODD = /personal voice|albert|bad news|good news|bahh|bells|boing|bubbles|cellos|jester|organ|superstar|trinoids|whisper|wobble|zarvox|fred|junior|ralph|kathy|grandma|grandpa|rocko|eddy|flo\b|reed|sandy|shelley/i;
  var reading = null, queue = [];
  function voice() {
    var v = synth ? synth.getVoices().filter(function (v) { return v.localService && /^en/i.test(v.lang) && !ODD.test(v.name); }) : [];
    function first(re) { return v.filter(function (x) { return re.test(x.name); })[0]; }
    return first(/premium|natural/i) || first(/enhanced/i) || first(/samantha|ava|zoe|allison|aria|jenny/i) || v.filter(function (x) { return x.default; })[0] || v[0];
  }
  if (synth && synth.addEventListener) synth.addEventListener("voiceschanged", function () { [].forEach.call(log.querySelectorAll(".say"), function (b) { b.hidden = !voice() && !b.dataset.rec; }); });
  function hush() {
    if (reading) { clearTimeout(reading.t); reading.b.textContent = "Read aloud"; reading = null; }
    queue = []; if (audio) { audio.pause(); audio = null; } if (synth) synth.cancel();
  }
  function readOut(b, words) {
    if (reading && reading.b === b) return hush();
    if (!recorded(words)) return deviceRead(b, words);
    hush();
    var me = reading = { b: b, t: 0 }; b.textContent = "Stop reading";
    function other() { if (reading === me) deviceRead(b, words); } // the recording couldn't load
    audio = new Audio("audio/" + nameOf(words) + ".m4a" + VERSION);
    audio.onplaying = function () { clearTimeout(me.t); };
    audio.onended = function () { if (reading === me) hush(); };
    audio.onerror = other; me.t = setTimeout(other, 6000);
    var p = audio.play(); if (p && p.catch) p.catch(other);
  }
  function deviceRead(b, words) {
    if (!synth) { hush(); b.textContent = "Sorry, this can't be read aloud right now"; return setTimeout(function () { b.textContent = "Read aloud"; }, 5000); }
    var busy = synth.speaking || synth.pending; hush();
    var me = reading = { b: b, t: 0 }; b.textContent = "Stop reading";
    function failed() { if (reading !== me) return; hush(); b.textContent = "Sorry, this browser can't read aloud"; setTimeout(function () { b.textContent = "Read aloud"; }, 5000); }
    function go(plain) {
      if (reading !== me) return;
      var parts = [""], started = false; // whole thoughts flow together; only long answers are split, because some browsers cut those off
      (words.match(/[^.!?]+(?:[.!?]+(?!\s|$)[^.!?]+)*[.!?]*\s*/g) || [words]).forEach(function (x) { if ((parts[parts.length - 1] + x).length > 220 && parts[parts.length - 1]) parts.push(x); else parts[parts.length - 1] += x; });
      queue = parts.filter(function (x) { return x.trim(); }).map(function (x, i, all) { // short pieces: long ones get cut off in some browsers
        var u = new SpeechSynthesisUtterance(x.trim()); u.lang = "en-US"; u.rate = 1; if (!plain) u.voice = voice();
        u.onstart = function () { started = true; clearTimeout(me.t); };
        if (i === all.length - 1) u.onend = function () { if (reading === me) hush(); };
        u.onerror = function (e) { if (reading === me && !/interrupted|canceled/.test(e.error || "")) failed(); };
        return u;
      });
      synth.resume(); queue.forEach(function (u) { synth.speak(u); });
      me.t = setTimeout(function () { if (started || reading !== me) return; synth.cancel(); var v = synth.getVoices().filter(function (x) { return x.default; })[0]; if (!plain && v && v.localService) setTimeout(function () { go(true); }, 120); else failed(); }, 2500);
    }
    if (busy) setTimeout(go, 120); else go(); // speaking straight after a cancel is ignored by some browsers
  }
  function say(html, who, type) {
    var d = document.createElement("div");
    d.className = "msg " + who + (type === "urgent" || type === "crisis" ? " urgent" : "");
    if (who === "me") d.textContent = html; else d.innerHTML = html.replace(/\bDr\. (?=[A-Z])/g, "Dr.&nbsp;");
    if (who === "bot") {
      var words = spoken(d.innerHTML), b = document.createElement("button");
      b.type = "button"; b.className = "say"; b.textContent = "Read aloud"; if (recorded(words)) b.dataset.rec = "1"; b.hidden = !voice() && !b.dataset.rec;
      b.addEventListener("click", function () { readOut(b, words); });
      d.appendChild(document.createElement("br")); d.appendChild(b);
    }
    log.appendChild(d);
    log.scrollTop = who === "bot" ? Math.max(0, d.offsetTop - log.offsetTop - 60) : log.scrollHeight;
  }
  function setChips(ids) {
    chips.innerHTML = ""; chips.scrollLeft = 0;
    ids.forEach(function (id) {
      var i = BY[id], b = document.createElement("button");
      b.type = "button"; b.textContent = i.q;
      b.addEventListener("click", function () { reply(i.q, { type: id, html: render(i), next: i.n || [] }); });
      chips.appendChild(b);
    });
  }
  var brain = null, brainReady = false, waiting = {}, count = 0;
  function startBrain() { // only after the chat is opened; skipped on data-saver and very slow connections
    var net = navigator.connection || {};
    if (brain || net.saveData || /2g/.test(net.effectiveType || "") || !window.Worker || !window.WebAssembly || !window.DecompressionStream) return;
    try {
      brain = new Worker("ai/worker.mjs" + VERSION, { type: "module" });
      brain.onmessage = function (e) {
        if (e.data.ready) brainReady = true;
        else if (e.data.failed) brainReady = false;
        else if (waiting[e.data.n]) { waiting[e.data.n](e.data.r); delete waiting[e.data.n]; }
      };
      brain.onerror = function () { brainReady = false; };
    } catch (err) { brain = null; }
  }
  function think(text, r, done) {
    if (!brainReady || r.type === "crisis" || r.type === "hello") return done(r);
    var n = ++count, t = setTimeout(function () { delete waiting[n]; done(r); }, 2000);
    waiting[n] = function (p) { clearTimeout(t); done(refine(text, r, p)); };
    brain.postMessage({ n: n, text: r.text || text, raw: text });
  }
  function reply(text, r) {
    hush(); stopMic();
    say(text, "me");
    setTimeout(function () { think(text, r, show); }, 250);
    function show(r) {
      say(r.html, "bot", r.type);
      if (r.ask && r.ask.length) {
        var box = document.createElement("div"); box.className = "asks";
        r.ask.forEach(function (id) {
          var b = document.createElement("button"); b.type = "button"; b.textContent = BY[id].q;
          b.addEventListener("click", function () { reply(BY[id].q, { type: id, html: render(BY[id]), next: BY[id].n || [] }); });
          box.appendChild(b);
        });
        log.lastChild.insertBefore(box, log.lastChild.querySelector(".src") || log.lastChild.querySelector(".say"));
      }
      setChips(r.type === "urgent" || r.type === "crisis" ? ["reach"] : r.next.concat(CHIPS.filter(function (c) { return c !== r.type && r.next.indexOf(c) < 0; })));
    }
  }
  /* ---------- Talk instead of type ----------
     Hold the mic to talk, let go to stop (or tap once to start and again to stop). The words land in the box for the visitor to check;
     nothing is sent for them. Only the browser's on-device speech recognition is used: if a browser would send the sound to a
     speech company, the mic is not offered. On phones without it, the button points to the microphone on the phone's own keyboard. */
  var mic = form.querySelector(".mic"), hear = root.querySelector(".helper-hear"), hint = input.placeholder;
  var Rec = window.SpeechRecognition || window.webkitSpeechRecognition, LOCAL = { langs: ["en-US"], processLocally: true };
  var micMode = "", rec = null, downAt = 0, held = false, micLimit = 0;
  function tell(x) { hear.textContent = x || ""; hear.hidden = !x; }
  function checkMic() {
    function other() { if (window.matchMedia("(pointer: coarse)").matches) { micMode = "keyboard"; mic.hidden = false; mic.setAttribute("aria-label", "How to talk instead of type"); mic.title = ""; } }
    if (!Rec || !Rec.available || !("processLocally" in Rec.prototype)) return other();
    Rec.available(LOCAL).then(function (a) {
      if (a === "unavailable") return other();
      micMode = a === "available" ? "ready" : "install"; mic.hidden = false; input.placeholder = hint = "Type, or hold the mic";
    }).catch(other);
  }
  function stopMic() { held = false; clearTimeout(micLimit); if (rec) { try { rec.stop(); } catch (e) {} } }
  function startMic() {
    if (micMode === "keyboard") { input.focus(); return tell("Tap the microphone on your phone's keyboard, then talk."); }
    if (micMode === "wait") return;
    if (micMode === "install") {
      micMode = "wait"; tell("Getting voice typing ready. This happens once and can take a minute.");
      return Rec.install(LOCAL).then(function (ok) { micMode = ok ? "ready" : "install"; tell(ok ? "Ready. Hold the mic and talk." : "Voice typing isn't available right now. Please type instead."); })
        .catch(function () { micMode = "install"; tell("Voice typing isn't available right now. Please type instead."); });
    }
    if (rec) return;
    hush();
    var before = input.value.trim(), me = rec = new Rec(), bad = "";
    me.lang = "en-US"; me.continuous = true; me.interimResults = true; me.processLocally = true;
    me.onstart = function () { mic.setAttribute("aria-pressed", "true"); input.placeholder = "Listening\u2026"; tell(held ? "Listening. Let go when you're done." : "Listening. Tap the mic when you're done."); };
    me.onresult = function (e) {
      var said = ""; for (var i = 0; i < e.results.length; i++) said += e.results[i][0].transcript + " ";
      input.value = (before + " " + said).replace(/\s+/g, " ").trim().slice(0, 800); input.scrollLeft = input.scrollWidth;
    };
    me.onerror = function (e) {
      bad = e.error === "not-allowed" ? "The microphone is blocked. Allow it in your browser's settings, or type instead."
        : e.error === "no-speech" ? "I didn't hear anything. Try again, or type instead." : e.error === "aborted" ? "" : "Voice typing isn't available right now. Please type instead.";
    };
    me.onend = function () {
      if (rec === me) rec = null; clearTimeout(micLimit); mic.setAttribute("aria-pressed", "false"); input.placeholder = hint;
      if (panel.hidden) return;
      tell(bad || (input.value.trim() ? "Check the words, then press send." : "")); if (!bad && input.value.trim()) input.focus();
    };
    tell("Starting the mic. If you are asked, choose Allow.");
    try { me.start(); micLimit = setTimeout(stopMic, 60000); } catch (e) { rec = null; tell("Voice typing isn't available right now. Please type instead."); }
  }
  function press() { if (rec) { downAt = 0; return stopMic(); } downAt = Date.now(); held = true; startMic(); }
  function release() { // a quick tap keeps listening until the next tap; a hold stops on release
    if (!held) return; held = false;
    if (downAt && Date.now() - downAt > 450) stopMic(); else if (rec && mic.getAttribute("aria-pressed") === "true") tell("Listening. Tap the mic when you're done.");
  }
  mic.addEventListener("pointerdown", function (e) { if (e.button) return; e.preventDefault(); try { mic.setPointerCapture(e.pointerId); } catch (x) {} press(); });
  mic.addEventListener("pointerup", release); mic.addEventListener("pointercancel", release);
  mic.addEventListener("contextmenu", function (e) { e.preventDefault(); });
  mic.addEventListener("keydown", function (e) { if ((e.key === " " || e.key === "Enter")) { e.preventDefault(); if (!e.repeat) press(); } });
  mic.addEventListener("keyup", function (e) { if (e.key === " " || e.key === "Enter") { e.preventDefault(); release(); } });
  mic.addEventListener("click", function (e) { if (e.detail === 0 && Date.now() - downAt > 800) { downAt = Date.now(); if (rec) stopMic(); else startMic(); } }); // screen readers send a click only
  setChips(CHIPS);
  form.addEventListener("submit", function (e) {
    e.preventDefault(); var t = input.value.trim(); input.value = ""; tell(""); if (rec) { rec.onresult = null; stopMic(); } if (t) reply(t, decide(t));
  });

  var greeted = false;
  function open(on) {
    panel.hidden = !on;
    toggle.setAttribute("aria-expanded", on);
    root.classList.toggle("open", on);
    if (on && !greeted) {
      greeted = true;
      startBrain(); checkMic();
      say(GREETING, "bot");
    }
    if (!on) { hush(); stopMic(); }
    if (on) input.focus(); else toggle.focus();
  }
  toggle.addEventListener("click", function () { open(panel.hidden); });
  root.querySelector(".helper-close").addEventListener("click", function () { open(false); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !panel.hidden) open(false); });
})();
