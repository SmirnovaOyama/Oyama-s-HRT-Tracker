import type { OpSecContent } from '../opsec/types';

/** The HRT guide. Every clinical statement here traces to a guideline, a
 *  product label or a paper named in the "sources" section; the search that
 *  produced them is recorded in docs/superpowers/plans/2026-12-01-hrt-guide.md.
 *  Gel amounts must agree with src/utils/gelUnits.ts (a test checks this). */
const EN: OpSecContent = {
    title: 'HRT guide',
    contentsLabel: 'Contents',
    disclaimerTitle: 'Read this first',
    disclaimer: [
        'This guide is general health information, put together by community contributors from published guidelines, product labels and medical papers. It is not medical advice, a diagnosis or a prescription, and it cannot replace a clinician who can examine you and read your blood tests.',
        'The doses quoted here are the ranges that guidelines and labels publish, shown so that you can recognise a dose that is far off. They are not a recommendation for you. Bodies differ, products differ, and a medicine bought outside a pharmacy may not contain what its box says.',
        'Hormone therapy carries real risks, including blood clots, liver injury and changes that cannot be undone. If you can reach a doctor, use one. If anything in the section “Stop and get help now” happens to you, get emergency care first and read later.',
        'Nothing here encourages you to start, stop or change a treatment on your own. Your decisions stay your own responsibility, and so does following the law where you live.',
    ],
    intro: 'Most harm from hormones comes from a few avoidable things: taking far more than is needed, taking the wrong medicine, measuring a dose wrongly, and not knowing which signals from the body are ordinary and which are an emergency. This guide goes through those in plain words, starting from the questions newcomers ask most: why is there a hard lump under my nipple, why am I so tired, and how much gel is one ruler.',
    basicHeading: 'Basics: what it does and how to take it',
    advancedHeading: 'Reactions: what you may notice, and when to worry',
    advancedNote:
        'Most of what follows is ordinary and passes. A few things are not. Each section ends with what should send you to a doctor, and the last one collects the signs that mean an emergency. If you cannot tell which kind you have, treat it as the serious kind.',
    extendedHeading: 'Background: the evidence behind this guide',
    extendedNote:
        'This part shows the working: the studies behind the advice above, with their numbers and their weak points. You do not need it to use the guide. Read it if you want to check what we wrote, or if you need something to show a doctor.',
    sections: [
        {
            id: 'what-hrt-does',
            title: 'What hormone therapy does, and what it cannot',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Feminising therapy is estradiol, usually together with something that lowers testosterone. Masculinising therapy is testosterone. Either one starts a second puberty, and puberty is slow whatever the dose.',
                },
                {
                    type: 'ul',
                    items: [
                        'Changes take months to begin and years to finish. The two timelines below come from the WPATH Standards of Care.',
                        'More is not faster. In the largest study of breast growth, 229 trans women followed for a year, the estradiol level in the blood did not predict how much the breasts grew. A review of the research found no sign that a higher estradiol level adds feminisation once testosterone is suppressed. A bigger dose adds risk and nothing else.',
                        'Some changes stay for good. Breast tissue stays after estradiol is stopped. A deeper voice, facial hair and clitoral growth stay after testosterone is stopped. Fertility may not come back.',
                        'Some things hormones do not change. Estradiol does not raise the voice or change height, and it thins a beard without removing it. Testosterone does not remove breast tissue.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: 'The curve this app draws is an estimate from average pharmacokinetics. It is not a measurement of your blood. Only a blood test tells you your own level.',
                },
            ],
        },
        {
            id: 'before-starting',
            title: 'Before the first dose',
            level: 'basic',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Get a baseline blood test if you can: sex hormones, liver enzymes, kidney function and potassium, blood count, and prolactin if cyproterone is planned. Later results mean much more when there is something to compare them with.',
                        'Decide about fertility first. Estradiol with a testosterone blocker lowers sperm production and it may not recover. Testosterone often stops ovulation, but not reliably. WPATH recommends discussing sperm or egg storage before hormones start.',
                        'Tell a clinician if any of these apply to you: a previous blood clot or a clotting disorder in the family, migraine with aura, liver disease, a hormone-sensitive cancer, heart disease or high blood pressure, kidney disease, bipolar disorder or any medicine for mood or seizures, or a possible pregnancy.',
                        'Smoking multiplies the main risks. It adds to the clot and heart risk of estrogen, and in trans men on testosterone it roughly doubled the odds of thickened blood. Stopping smoking does more for your safety than any choice of product.',
                        'Use estradiol, not birth-control pills. Most contraceptive pills contain ethinylestradiol, which carries a much higher clot risk. WPATH recommends against ethinylestradiol and suggests against conjugated estrogens for this purpose.',
                        'Know what you are taking. Check the active ingredient, the strength and the expiry date on every new box or vial. Products from unofficial sources may be under-dosed, over-dosed or not sterile.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'This guide describes adult care. If you are under 18, the doses are different and depend on the stage of puberty, so the published ranges below do not apply to you. Please find a specialist service.',
                },
            ],
        },
        {
            id: 'timeline-feminising',
            title: 'Feminising therapy: what changes, and when',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'These are the expected times from the WPATH Standards of Care, version 8. The first figure is when a change usually begins, the second when it is usually complete.',
                },
                {
                    type: 'ul',
                    items: [
                        'Fewer spontaneous erections and a lower sex drive: begin at 1 to 3 months.',
                        'Softer, less oily skin: begins at 3 to 6 months.',
                        'Breast growth: begins at 3 to 6 months, complete at 2 to 5 years.',
                        'Body fat moving to the hips and thighs: begins at 3 to 6 months, complete at 2 to 5 years.',
                        'Less muscle mass and strength: begins at 3 to 6 months, complete at 1 to 2 years.',
                        'Smaller testicles: begins at 3 to 6 months.',
                        'Lower sperm production: when it begins is not known, and the full effect is reached by about 2 years.',
                        'Thinner, slower-growing body and facial hair: begins at 6 to 12 months and takes more than 3 years.',
                        'Voice: no change. Voice work is done by training, not by hormones.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Age, genes and how long the first puberty ran all shape the result. Two people on the same dose can end up in different places, and neither did anything wrong.',
                },
            ],
        },
        {
            id: 'timeline-masculinising',
            title: 'Masculinising therapy: what changes, and when',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'From the same WPATH table, for testosterone.',
                },
                {
                    type: 'ul',
                    items: [
                        'Oilier skin and acne: begin at 1 to 6 months, settle by 1 to 2 years.',
                        'Periods stopping: within 1 to 6 months.',
                        'Clitoral growth: begins at 1 to 6 months, complete at 1 to 2 years.',
                        'Vaginal dryness and thinning: begin at 1 to 6 months.',
                        'A deeper voice: begins at 1 to 6 months, complete at 1 to 2 years. It does not reverse.',
                        'Body fat moving away from the hips: begins at 1 to 6 months, complete at 2 to 5 years.',
                        'More muscle mass and strength: begins at 6 to 12 months, complete at 2 to 5 years.',
                        'Facial and body hair: begins at 6 to 12 months and can take more than 5 years.',
                        'Scalp hair loss, in those whose family has it: from 6 to 12 months onward.',
                    ],
                },
            ],
        },
        {
            id: 'tablets',
            title: 'Estradiol tablets: swallowed or under the tongue',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'WPATH lists 2 to 6 mg of estradiol a day in total for tablets, whether swallowed or taken under the tongue. Estradiol valerate tablets carry a little less estradiol per milligram, about three quarters.',
                },
                {
                    type: 'ul',
                    items: [
                        'Swallowed: the tablet passes through the gut and the liver first. The level rises slowly and stays fairly flat; in one study of trans women it peaked about 8 hours after a 1 mg tablet.',
                        'Under the tongue: estradiol is absorbed through the lining of the mouth and skips the liver on the way in. In the same study the same 1 mg peaked after about 1 hour and about four times higher, 144 against 35 pg/mL. Then it falls quickly, mostly within 6 hours.',
                        'Because the level under the tongue rises and falls so fast, the daily amount is sometimes split into several doses. A 2024 randomised trial of 39 people, all also taking spironolactone, found no difference in testosterone suppression between one and two sublingual doses a day; transdermal estradiol suppressed testosterone faster and with lower total estradiol doses.',
                        'To take a tablet under the tongue, put it there and leave it until it has fully dissolved. Do not chew or swallow it, and do not eat or drink until it is gone.',
                        'Taking tablets under the tongue is off-label. The researchers who measured it wrote that the right dose, the effect and the safety of this route are still unknown.',
                        'Do not crush, split or chew a slow-release tablet. It can release too much at once, and the label warns against it.',
                        'If you vomit or have diarrhoea soon after a dose, part of it may not have been absorbed. Ask a pharmacist whether to take another tablet instead of deciding yourself.',
                        'Take tablets at the same times each day, and count every route together. Half the dose swallowed and half under the tongue is still the whole dose.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'tip',
                    text: 'After a dose under the tongue, a blood test an hour later and a blood test ten hours later look like two different people. Write down the time of your last dose when you have blood taken.',
                },
            ],
        },
        {
            id: 'gel',
            title: 'Estradiol gel: how much is one ruler?',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Gel is sold by count, such as a ruler, a pump or a sachet, and the same count means different amounts in different packs. Always turn the count into milligrams of estradiol.',
                },
                {
                    type: 'ul',
                    items: [
                        'Oestrogel 0.06% in a tube with a measuring ruler (sold in China as 爱斯妥): one full ruler is 2.5 g of gel, which holds 1.5 mg of estradiol. Half a ruler is 1.25 g of gel and 0.75 mg.',
                        'Oestrogel or EstroGel 0.06% in a pump: one press is 1.25 g of gel, which holds 0.75 mg of estradiol. One ruler therefore equals two presses, not one.',
                        'Any 0.06% gel by weight: 1 g of gel holds 0.6 mg of estradiol.',
                        'Sandrena and Divigel 0.1% sachets: 1 g of gel holds 1 mg of estradiol. Sachets come in sizes from 0.25 g to 1.25 g, and the size is printed on each one.',
                    ],
                },
                {
                    type: 'math',
                    text: 'm_{\\mathrm{E2}}\\,[\\mathrm{mg}] = m_{\\mathrm{gel}}\\,[\\mathrm{g}] \\times c\\,[\\%] \\times 10',
                    caption:
                        'Estradiol in milligrams is the weight of gel in grams, times the strength in percent, times ten. For one ruler of 0.06% gel: 2.5 × 0.06 × 10 = 1.5 mg.',
                },
                {
                    type: 'p',
                    text: 'The dose form in this app knows these packs. Choose yours and enter rulers, presses or sachets, and it records the milligrams for you.',
                },
                {
                    type: 'p',
                    text: 'Guidelines do not give one gel dose for gender-affirming care; WPATH only says the amount depends on the product and its strength. The menopause labels use 1.25 to 5 g a day, which is 0.75 to 3 mg of estradiol. What tells you whether your amount is right is a blood test, because skin differs a great deal between people.',
                },
                {
                    type: 'ol',
                    items: [
                        'Use clean, dry, unbroken skin. After a shower is fine once the skin is dry.',
                        'Spread it thin over a wide area. The EstroGel label uses the whole arm from wrist to shoulder; the Divigel label uses the upper thigh, over an area of about two palm prints for a sachet. For more than one ruler, use both arms, or arms and thighs.',
                        'Never put it on the breasts, the face, the genitals, or irritated or broken skin.',
                        'Let it dry before dressing, usually 2 to 5 minutes. The gel contains alcohol and burns until it is dry, so stay away from flames and cigarettes.',
                        'Wash your hands with soap straight afterwards.',
                        'Keep other people off that skin for at least an hour, and cover it with clothing around children, partners and pets. Estradiol passes to them through skin contact.',
                        'Do not wash the area for at least an hour, and longer is better. In the label study, washing after one hour cut the day’s estradiol level by about 22%.',
                        'Keep your skincare the same from day to day. In the label studies a moisturiser applied an hour later raised absorption by about 38%, and a sunscreen lowered it by about 16%.',
                        'Apply it at about the same time each day. If you miss a day, do not double the next one.',
                        'Move the spot a little from day to day, and keep off skin that is still red or sore from the last application.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'tip',
                    text: 'Two people using the same number of rulers can have very different levels. If your result is low after a few weeks of careful use, the answer may be a different route and not more gel.',
                },
            ],
        },
        {
            id: 'patches',
            title: 'Estradiol patches',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'WPATH lists 0.025 to 0.2 mg a day for patches. The number on the box is the amount released per day: a “100” patch gives 100 micrograms, which is 0.1 mg, each day it is worn.',
                },
                {
                    type: 'ul',
                    items: [
                        'Where: clean, dry skin of the lower abdomen or the buttock. Never on the breasts, and not on the waistline, where clothing rubs it off.',
                        'How: press it on firmly with the palm for about 10 seconds, and check that the edges are stuck.',
                        'When: some brands are changed twice a week and others once a week. Read the box, and keep to the same days.',
                        'Rotate: use a new spot each time, and leave a week before going back to an old one.',
                        'When you move it, keep off skin that is still red or sore, or that has just had a patch on it.',
                        'Avoid heat: a sauna, a hot bath, a hot-water bottle, an electric blanket or a long time in the sun can make the patch release estradiol faster.',
                        'Do not cut a patch. A cut patch can release its medicine unevenly; choose a different site instead.',
                        'Mild redness or itching under a patch is common. A spreading rash, blisters, or broken skin is a reason to take it off and ask your prescriber.',
                        'If one falls off: stick the same patch back on, or put a new one somewhere else, and keep to your usual change days.',
                        'If you forget: put a new one on as soon as you remember, and keep to your usual change days.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Patches and gel reach the blood through the skin and not through the liver. In studies of menopausal women they did not raise the clot risk, while tablets did. The estimate for the skin route is lower, not zero, so it is not risk-free. For that reason WPATH suggests the skin route for people over 45 and for anyone who has had a clot.',
                },
            ],
        },
        {
            id: 'estradiol-injections',
            title: 'Estradiol injections',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Injectable estradiol is an ester dissolved in oil: valerate, cypionate, enanthate or undecylate. The ester decides how long one dose lasts. Valerate is the shortest of these, cypionate and enanthate last longer, and undecylate lasts longest.',
                },
                {
                    type: 'ul',
                    items: [
                        'WPATH lists 2 to 10 mg a week, or 5 to 30 mg every two weeks, of estradiol valerate or cypionate.',
                        'A 2024 review of measured blood levels concluded that those ranges start too high and keep people above the female range for much of each cycle. It suggests starting at 5 mg a week or less and adjusting by blood test. A 2025 study of 562 people using injectable estradiol found most had levels above 200 pg/mL; among weekly injectors who were in the guideline range, the median dose was 4 mg. Time since the last injection mattered, while injection route and ester did not significantly change levels.',
                        'An injection into muscle and an injection under the skin reached the same estradiol levels in a comparison of 130 patients. The product labels describe injection into muscle only.',
                        'After an injection the level peaks within days and then falls until the next one. A blood test halfway through the cycle and one just before the next injection give different numbers, so note which it was.',
                    ],
                },
                {
                    type: 'math',
                    text: 'V\\,[\\mathrm{mL}] = \\frac{D\\,[\\mathrm{mg}]}{C\\,[\\mathrm{mg/mL}]}',
                    caption:
                        'The volume to draw up is the dose divided by the concentration printed on the vial. 4 mg from a 40 mg/mL vial is 0.1 mL; the same 4 mg from a 10 mg/mL vial is 0.4 mL. Check the concentration again every time you open a new vial, because the same volume from a stronger vial is a fourfold overdose.',
                },
                {
                    type: 'ol',
                    items: [
                        'Use a new sterile syringe and a new sterile needle every single time. Never share them and never reuse them.',
                        'Wash your hands. Wipe the rubber stopper of the vial and the skin with an alcohol swab, and let both dry.',
                        'Look at the oil. If it is cloudy, has particles in it, or the seal is damaged, do not use it.',
                        'Change the injection site each time.',
                        'If you form scars easily, tell your prescriber. Repeated injections in the same area can leave firm lumps, dark marks or scars.',
                        'Put used needles in a hard, closed container, not loose in the rubbish.',
                        'Learn the technique in person at least once, from a nurse, a clinic or a harm-reduction service. A page of text cannot show you where the needle goes.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'A vial made outside a licensed factory has an unknown dose and unknown sterility. If an injection site becomes hot, swollen and more painful over the following days, or you get a fever, see a doctor the same day. That is how an abscess begins. Do not squeeze it. Redness that spreads quickly, pus, or a fever with chills needs the same urgent care.',
                },
            ],
        },
        {
            id: 'testosterone-blockers',
            title: 'Testosterone blockers: cyproterone, spironolactone and others',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'With testes in place, estradiol alone at usual doses often leaves testosterone above the female range. In one large study it stayed at 5.5 nmol/L on estrogen alone. A blocker is added to bring it down. After an orchiectomy no blocker is needed.',
                },
                {
                    type: 'ul',
                    items: [
                        'Cyproterone acetate: WPATH lists 10 mg a day. In the study behind that figure, 10 mg lowered testosterone just as well as 25, 50 or 100 mg, and all of them brought it under 2 nmol/L. The lower dose raised prolactin less. Many tablets are 50 mg, which is five days’ worth, so they are cut. Its known risks are a brain tumour called a meningioma, which grows more likely with dose and with years of use, raised prolactin, low mood, tiredness, and liver injury at high doses.',
                        'Spironolactone: WPATH lists 100 to 300 mg a day. It is a water tablet, so expect to pass more urine, feel thirsty, and sometimes feel dizzy on standing up. It raises potassium. Avoid potassium supplements and “low-sodium” salt substitutes while taking it, and have potassium and kidney function checked. In a study of 318 people, high potassium appeared in 1.5% of those aged 45 or under and in 8.9% of those older.',
                        'GnRH agonists, such as leuprorelin and triptorelin: depot injections every one, three or six months that switch off the body’s own testosterone production. They are effective and expensive. Testosterone can rise briefly in the first weeks before it falls.',
                        'Bicalutamide: it blocks the testosterone receptor without lowering testosterone, so a blood test goes on showing a high level. It has caused rare but serious liver injury. A 2025 retrospective cohort of 84 trans feminine adolescents and young adults found no clinically significant rise in liver enzymes over about a year compared with other regimens, though mild AST elevation was more common; monitoring is still needed and WPATH advises choosing the better-studied medicines.',
                        'Do not stack several testosterone blockers on your own, and do not raise one because the testosterone is not falling fast enough. Each has its own risks, and the combinations have not been studied.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'warning',
                    text: 'A higher dose of cyproterone does not lower testosterone any further. It only adds risk.',
                },
            ],
        },
        {
            id: 'progesterone',
            title: 'Progesterone and other progestogens',
            level: 'basic',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'There is no good evidence that progesterone improves breast development, and no proof that it does not. A review of the question found only a few low-quality studies. Some people report a benefit, and some report a worse mood.',
                        'Micronised progesterone by mouth is usually 100 to 200 mg, taken at bedtime. It causes drowsiness and dizziness, which is why its label says bedtime and warns about driving.',
                        'Some progesterone capsules are made with peanut oil. Do not take them if you are allergic to peanuts.',
                        'Cyproterone is itself a strong progestogen, and medroxyprogesterone is another, so check what you already take before adding one more. Some progestogens, including cyproterone and injectable medroxyprogesterone acetate, have been linked to a benign brain tumour called meningioma after prolonged use; a 2026 meta-analysis found no signal for micronised progesterone or spironolactone, but the evidence is limited.',
                        'Rectal use of progesterone capsules is common in the community and has not been studied in trans people.',
                        'Progesterone is not contraception. It does not reliably stop ovulation, and it does not protect against pregnancy.',
                        'Progesterone is cleared by the liver. If you have liver disease, tell your prescriber before you start, and have the liver tests they ask for.',
                    ],
                },
            ],
        },
        {
            id: 'testosterone',
            title: 'Testosterone: injections and gel',
            level: 'basic',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'WPATH lists testosterone enanthate or cypionate at 50 to 100 mg a week, or 100 to 200 mg every two weeks; testosterone undecanoate at 1000 mg every 12 weeks; gel at 50 to 100 mg a day; and patches at 2.5 to 7.5 mg a day.',
                        'Smaller doses given more often make smaller swings. A weekly injection keeps the level steadier than double the amount every two weeks.',
                        'Injection under the skin works as well as injection into muscle. In a study of 63 patients everyone reached the male range, and all 22 who had switched from muscle preferred it.',
                        'The vial arithmetic above applies here too. 50 mg from a 200 mg/mL vial is 0.25 mL, and so do the rules about sterile needles.',
                        'Testosterone undecanoate is given by a clinician. In rare cases the oil reaches the lungs and causes coughing and difficulty breathing within minutes, so the label requires 30 minutes of observation afterwards.',
                        'Gel: the AndroGel 1.62% label allows only the shoulders and upper arms; other brands differ, so read your own. Let it dry, cover it with clothing, wash your hands, and do not shower or swim for 2 hours.',
                        'Testosterone gel passes to other people through skin contact, and through shirts, towels and sheets. Children exposed this way have developed signs of male puberty. Keep the area covered and washed before close contact.',
                        'Testosterone is not contraception. Pregnancy is possible even when periods have stopped, and testosterone harms a developing fetus. If you could be pregnant, stop and see a doctor.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'warning',
                    text: 'A higher dose of testosterone does not masculinise faster. It thickens the blood and raises blood pressure.',
                },
            ],
        },
        {
            id: 'missed-doses',
            title: 'Missed, late and stopped doses',
            level: 'basic',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Daily tablets or gel: take the dose when you remember, unless the next one is nearly due. Never take two to catch up.',
                        'Patches: put a new one on as soon as you remember, and keep to your usual change days.',
                        'Injections: if you are a day or two late, inject the usual dose and carry on. Do not add extra to make up for it.',
                        'One missed dose does not undo your progress. Changes are built over months.',
                        'Stopping with your gonads in place: your own hormones come back over weeks to months. Some changes fade, while breast tissue and a deepened voice stay.',
                        'Stopping after your gonads have been removed: your body then has no sex hormone at all. That brings hot flushes, low mood and, over the years, loss of bone. After gonad removal some sex hormone is needed for life.',
                        'Before an operation: follow what your surgeon and prescriber tell you about pausing hormones. Do not decide this alone.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Signs of too much differ by medicine: nausea, vomiting, dizziness, drowsiness, a racing heart, or stronger hormone side effects. If you take clearly too much, or a child or pet comes into contact with the medicine, call a poison centre or get medical help right away, and bring the box or packaging. Do not wait to see what happens.',
                },
            ],
        },
        {
            id: 'blood-tests',
            title: 'Blood tests: when, what, and what the numbers mean',
            level: 'basic',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'When: before starting, then every 3 months during the first year and after any change of dose, then once or twice a year. That is the WPATH schedule.',
                        'On feminising therapy: estradiol and testosterone. The Endocrine Society guideline aims for estradiol of 100 to 200 pg/mL (367 to 734 pmol/L) and testosterone under 50 ng/dL (1.7 nmol/L). A 2025 systematic review of 49 studies found no evidence that this estradiol range reliably indicates sufficient feminisation or prevents adverse events; it is a guideline target, not a proven threshold. Add potassium and kidney function on spironolactone, prolactin on cyproterone, and liver enzymes on cyproterone, bicalutamide or tablets.',
                        'On masculinising therapy: testosterone, aiming for 400 to 700 ng/dL (13.9 to 24.3 nmol/L), measured halfway between injections. Add hematocrit before starting, every 3 months in the first year, then once or twice a year. A hematocrit above 0.50 needs a clinician’s attention.',
                        'Units: 1 pg/mL of estradiol is 3.67 pmol/L. 1 nmol/L of testosterone is 28.8 ng/dL. Check which unit your report uses before comparing numbers.',
                        'Timing: have blood taken the same number of hours after a tablet or gel each time. With injections, note the day of the cycle.',
                        'Half-life and steady state: the half-life is the time the level takes to fall by half. With a fixed interval between doses the level builds up and reaches a steady state after about 4 or 5 half-lives, and then each dose repeats a similar peak and trough.',
                        'A trough is usually drawn just before the next dose. A peak is drawn at a time that depends on the form and the route. A result means little without the time it was taken, so write it down.',
                        'Ethinylestradiol and conjugated estrogens are not measured by an estradiol test. Someone taking them can show a low estradiol result while actually taking too much.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Enter each result in the Labs tab of this app. The app uses it to fit its curve to your body, and the record is what a doctor will want to see.',
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: 'One number is a snapshot of one moment. Decide from the trend over several tests and from how you feel, not from a single reading.',
                },
            ],
        },
        {
            id: 'breast-lumps',
            title: 'A hard, sore lump under the nipple',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'Nearly everyone on estradiol asks about this in the first months. A firm, rubbery disc right behind the nipple, about the size of a coin, sore when pressed or bumped, is a breast bud. It is the gland itself beginning to grow, and it is how breast development starts in every puberty. Doctors see the same firm, tender tissue in the early months of any new growth of breast gland.',
                },
                {
                    type: 'ul',
                    items: [
                        'Soreness is often the first sign that anything is happening.',
                        'One side often starts first or grows faster. Uneven growth is common.',
                        'The tenderness belongs to the early, growing stage. It eases as the tissue matures, and the bud softens and spreads as more tissue forms around it.',
                        'Leave it alone. Do not squeeze it, massage it hard or try to break it up. A soft top or light padding helps if clothing hurts.',
                        'Expect modest growth. In the study of 229 trans women, the difference between the chest measured over the breasts and the chest measured under them averaged 7.9 cm after the first year, and about half had less than an AAA cup at that point. Most of the growth came in the first 6 months. WPATH puts full development at 2 to 5 years.',
                        'More estradiol does not make them larger. In that study the women with the highest estradiol levels grew no more than those with the lowest.',
                    ],
                },
                {
                    type: 'p',
                    text: 'A breast bud is under the nipple, on its own, rubbery and tender. Have a doctor look at anything that differs from that:',
                },
                {
                    type: 'ul',
                    items: [
                        'A lump that is stone-hard, uneven in shape, painless, growing, or fixed so that it does not move under the skin.',
                        'A lump away from the nipple, or in the armpit.',
                        'Skin that dimples or puckers, a nipple newly pulled inward, or a sore that does not heal.',
                        'Bloody or clear fluid from one nipple.',
                        'A breast that is red, hot and swollen, with a fever. That is an infection.',
                        'Milky fluid from the nipples. Have prolactin measured, especially if you take cyproterone.',
                    ],
                },
                {
                    type: 'p',
                    text: 'For a sense of proportion: among 2616 trans women in the Netherlands, 5% ever had a breast biopsy, and 88% of those found something benign, most often a fibroadenoma. Breast cancer does occur. On estrogen it is about 46 times as common as in cis men, and about a third as common as in cis women. The authors conclude that the screening advice for cis women fits trans women on hormones, so take part in your local screening when you reach its age. A 2023 meta-analysis found the same direction with wide uncertainty: in trans women the standardised incidence ratio was about 22.5 compared with cis men and 0.30 compared with cis women, and in trans men about 63 compared with cis men and 0.42 compared with cis women.',
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: 'On testosterone, breast tissue stays unless it is removed by surgery. The cancer risk in trans men is lower than in cis women and is not zero, so a new lump still deserves a look.',
                },
            ],
        },
        {
            id: 'mood',
            title: 'Mood: low, flat, swinging or racing',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'On average, people feel better on hormones. A review of 20 studies found less depression, less anxiety and a better quality of life, though the studies were weak. In a randomised trial, people who started testosterone at once had less depression and fewer suicidal thoughts three months later than people who waited. Averages hide individuals, and hormones can also unsettle mood, mostly when a level is wrong or keeps swinging.',
                },
                {
                    type: 'ul',
                    items: [
                        'Cyproterone: depressive moods and tiredness are listed on its label as common side effects. If a flat or depressed mood began after you started it or raised it, tell your prescriber. Often the dose can come down to 10 mg.',
                        'Both hormones low: when testosterone is suppressed and estradiol is too low, the body is in something like menopause. Low mood, low energy, hot flushes and poor sleep come with it. A blood test shows this.',
                        'Progestogens: some people feel better on them and some feel worse.',
                        'Life itself: transition brings stress, waiting, isolation and sometimes danger. Not every bad week comes from a tablet.',
                    ],
                },
                {
                    type: 'ul',
                    items: [
                        'Swings: a dose under the tongue peaks and falls within hours, and an injection wears off before the next one. Some people notice irritability or a low mood at the bottom of the cycle. Nobody has measured this properly in trans people, so treat it as likely but unproven. Smaller, more frequent doses, or a gel or patch, make the level flatter.',
                        'Crying more easily, or feeling emotions closer to the surface, is widely reported on estradiol and hardly studied. It is not an illness.',
                        'Testosterone and anger: a European study that followed trans people for up to three years found that anger did not follow testosterone levels. It followed existing psychological difficulties.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Mania is rare and needs care. In one trial healthy men were given 600 mg of testosterone cypionate a week, six to twelve times a usual gender-affirming dose. 84% showed little change, 12% became mildly hypomanic and 4% markedly so, and nothing predicted who would. Very high doses can therefore set it off in a minority. For usual doses of testosterone or estradiol in trans people we found no study showing mania, only individual case reports.',
                },
                {
                    type: 'ul',
                    items: [
                        'If you have bipolar disorder, or have ever had mania or psychosis: starting, stopping or sharply changing any sex hormone is a moment of risk. Plan it together with whoever treats your mood, and keep taking your mood stabiliser.',
                        'If you take lamotrigine: estrogen-containing medicines make the body clear it faster. Ethinylestradiol roughly doubles its clearance, and the lamotrigine label warns that hormone replacement may interfere in the same way. The level can drop when estrogen is started and rise when it is stopped. Tell the prescriber before either.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Signs of mania or hypomania, when they last for days:',
                },
                {
                    type: 'ul',
                    items: [
                        'Sleeping far less than usual without feeling tired.',
                        'Racing thoughts, or talking so fast that others cannot follow.',
                        'Unusual spending, risk-taking or sexual impulsiveness.',
                        'Feeling unstoppable, or being irritable in a way that is not like you.',
                        'People who know you saying that you are not yourself.',
                    ],
                },
                {
                    type: 'p',
                    text: 'If that is happening, get psychiatric help urgently. Do not raise your dose, and do not stop everything at once on your own either.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Thoughts of ending your life are an emergency, whatever caused them. Contact a crisis line, an emergency service or a person you trust now. WPATH is explicit that worsening mental health is not by itself a reason to take hormones away: the task is to find the cause.',
                },
            ],
        },
        {
            id: 'tiredness',
            title: 'Tired, sleepy or dizzy',
            level: 'advanced',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Progesterone by mouth: the liver turns it into substances that act on the same brain receptor as sedatives. In trials it shortens the time it takes to fall asleep. That is why it is taken at bedtime. Its label describes a few people who, on first taking it, had extreme dizziness, drowsiness, blurred vision and trouble walking.',
                        'Cyproterone: its label calls fatigue common and warns against driving when affected. It adds to the low energy of low testosterone.',
                        'Spironolactone: it is a water tablet. Too little fluid and low blood pressure cause dizziness on standing up and a feeling of weakness. Heat, alcohol, heavy sweating, vomiting and diarrhoea make it worse. Drink enough and stand up slowly.',
                        'Both hormones low: see the mood section. Tiredness with hot flushes points this way.',
                        'Too much estrogen: the label lists nausea, vomiting, breast tenderness, abdominal pain, drowsiness and fatigue as signs of overdose.',
                        'On testosterone, most people report more energy. Testosterone can worsen sleep apnoea, though, especially with a higher body weight or lung disease. Loud snoring with daytime sleepiness is worth reporting.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Tiredness that lasts more than a few weeks deserves a blood test: hormones, potassium and sodium, and a blood count. Do not drive or use machinery while a medicine makes you drowsy.',
                },
            ],
        },
        {
            id: 'liver-gallbladder',
            title: 'Liver and gallbladder',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'The liver processes estradiol and some testosterone blockers, so it is an organ to watch. Early liver trouble often causes no symptoms at all. When symptoms do appear they can be yellowing of the skin or eyes, dark urine, pale stools, pain in the upper right of the belly, nausea, tiredness or itchy skin.',
                },
                {
                    type: 'ul',
                    items: [
                        'Yellowing of the skin or eyes, dark urine, pale stools, or pain in the upper right of the belly that does not pass needs emergency assessment. These can be signs of liver injury: go to an emergency department or call your local emergency number, and do not wait for a routine appointment or a liver test.',
                        'Alcohol adds to the work the liver has to do. Ask your prescriber what is safe for you while you are on treatment, and take extra care if you already have liver disease.',
                        'Gallbladder: oral estrogen may raise the risk of gallstones. Pain in the upper right or the upper middle of the belly, especially after eating, with nausea or fever, is a reason to get medical help.',
                        'Cyproterone and bicalutamide ask more of the liver, so people taking them need the closer liver tests their prescriber orders.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Yellowing of the skin or eyes, dark urine, pale stools or pain in the upper right of the belly is an emergency: go to an emergency department or call your local emergency number, and do not wait for a routine appointment. Routine liver tests are arranged separately by your prescriber, and your drinking is worth discussing there too.',
                },
            ],
        },
        {
            id: 'changes-feminising',
            title: 'Other common changes on feminising therapy',
            level: 'advanced',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Erections and sex drive fall within the first three months.',
                        'Hot flushes and night sweats mean the level is low or swinging. They are common after an orchiectomy and after missed doses.',
                        'Headache, breast tenderness and nausea are the common side effects on the estradiol label. If they are strong, the dose may be too high.',
                        'Passing urine often and feeling thirsty: this is spironolactone working as a water tablet.',
                        'Weight gain and mood swings are on the usual lists of estrogen side effects.',
                        'A new migraine, or a migraine that now comes with flashing zigzags, numbness or trouble speaking, should be reported to a doctor soon, because it changes how the risk of stroke is judged.',
                        'Estrogens can make the body hold water, so mild swelling of both ankles can occur. Swelling of one leg is a different matter: see “Stop and get help now”.',
                    ],
                },
            ],
        },
        {
            id: 'changes-masculinising',
            title: 'Other common changes on masculinising therapy',
            level: 'advanced',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Acne is at its worst around 6 months. In long-term follow-up 94% had none or only mild acne.',
                        'Voice: in a small study everyone reached the usual male pitch range within 6 months, with some not changing at all in the first 3. The change is permanent.',
                        'Scalp hair: after years on testosterone about a third had mild hair loss at the temples and another third had moderate to severe male-pattern loss.',
                        'Periods usually stop within 6 months. Bleeding that continues, or that comes back after stopping, should be checked.',
                        'Vaginal dryness and thinning can cause soreness and bleeding with sex. Local treatments exist, so ask.',
                        'Thickened blood: in a study of trans men, hematocrit went above 0.50 in 11%. It rises most in the first year. Smoking, a higher body weight and long-acting undecanoate injections made it more likely. The first steps the authors advise are to stop smoking, switch to gel, and lose weight if it is high. A 2024 systematic review of 19 studies found erythrocytosis in 0 to 29.3% of people on testosterone, severe in 0.5 to 2.3%, and most often in the first year; a 2025 review found no clear consensus on management and linked higher risk to intramuscular forms, higher doses and older age.',
                        'Blood pressure can rise. Have it measured from time to time.',
                    ],
                },
            ],
        },
        {
            id: 'bleeding',
            title: 'Bleeding and period changes',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'On testosterone, periods usually stop within a few months. Breakthrough bleeding is still common: studies report it in up to about one third of people who have used testosterone for longer. Light, occasional bleeding that settles can be written down and raised at your next visit.',
                },
                {
                    type: 'ul',
                    items: [
                        'Bleeding that lasts for months, gets heavier, comes with marked pain, happens after sex, or starts again after a year without periods needs to be assessed.',
                        'When you bleed, rule out pregnancy first. Testosterone is not contraception, and no periods does not mean you cannot become pregnant. A pregnancy test may be needed.',
                        'Your doctor may look for causes such as a problem with the lining of the womb, a change in the cervix, vaginal dryness and thinning, or an infection. Do not raise or stop your dose on your own to try to stop the bleeding.',
                        'On estradiol, unusual bleeding such as blood in the urine or stool, bleeding from the genitals, or bruising without a cause needs its source checked. Do not assume it is an ordinary effect of hormones.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Heavy bleeding, such as soaking a pad in an hour or passing large clots, with dizziness, a racing heart, pale skin or fainting, is an emergency. Call an ambulance or go to an emergency department. Persistent, painful or new bleeding after a year without periods needs a doctor, and testosterone is not contraception.',
                },
            ],
        },
        {
            id: 'interactions-surgery',
            title: 'Drug interactions and surgery',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: "Many medicines change how the body handles hormones. CYP3A4 inducers such as carbamazepine, phenytoin, rifampicin and St John's wort can make the body clear estradiol or a progestogen faster. Other medicines, among them ketoconazole, itraconazole and some HIV medicines, can push the level up or down depending on the medicine. Most of this evidence comes from pharmacokinetic studies, and the real effect differs from person to person.",
                },
                {
                    type: 'ul',
                    items: [
                        "Tell your prescriber and pharmacist about every prescription medicine, over-the-counter drug, herbal product and supplement you take, including anti-seizure medicines, antifungals, HIV medicines, anticoagulants and St John's wort.",
                        'Grapefruit can change how some oral medicines are handled. Check your label or ask a pharmacist whether you need to avoid it.',
                        'Smoking raises the risk of clots, and alcohol adds work to the liver. Both add to the risks of hormone therapy.',
                        'Before an operation, a hospital stay or a dental procedure, tell the surgeon, the anaesthetist and the nurses about every hormone, blocker, progestogen and anticoagulant you take. Whether to pause estradiol or testosterone is for the surgical and anaesthetic team to decide. Do not stop on your own.',
                        'HIV care: a 2024 review found that PrEP with tenofovir/emtricitabine is expected to remain effective with feminising hormones, while some antiretroviral medicines can raise or lower hormone levels; unboosted integrase inhibitors and some other HIV medicines are not expected to interact. Tell your HIV clinician and pharmacist about your hormones, and mention overlapping effects on weight, cholesterol, heart and bone.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Do not stop or add a medicine that may interact with your hormones on your own, and do not stop your hormones just because you are having an operation. Clot risk is higher around surgery, and the medical team will arrange prevention. Chest pain, shortness of breath, swelling in one leg or unusual bleeding means getting medical help at once.',
                },
            ],
        },
        {
            id: 'sexual-fertility',
            title: 'Sexual health and fertility',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'Libido varies: some people notice more desire, some less, and some no change. Feminising therapy can make erections less frequent or less firm and lower semen volume; testosterone can cause vaginal dryness, pain with penetration and bleeding. These changes are not always reversible, and they say nothing about your worth.',
                },
                {
                    type: 'ul',
                    items: [
                        'Vaginal dryness and pain with sex: water-based or silicone-based lubricant and a vaginal moisturiser can help, and avoid washes and products with perfume or other irritants. A 2026 BASHH best-practice statement says testosterone-associated vulvovaginitis is common, reported in 64 to 78% over five years; diagnosis is clinical and symptom severity does not track hormone levels. It recommends examination to rule out infection and first-line prescribed topical vaginal estrogen, with review for long-term maintenance.',
                        'Fertility: estradiol and testosterone can suppress fertility, but neither reliably makes anyone sterile. If you might want children, or are not sure, ask about sperm, egg or embryo storage before starting.',
                        'Fertility may recover after stopping, and it may not recover fully. Storage is easier to arrange before treatment than after. A 2025 systematic review found uptake of fertility preservation remains low even though many people want biological children; cost, discomfort, limited expertise and inconsistent counselling are common barriers, and early affirming counselling helps. A 2026 ASRM committee opinion reviews reproductive and gynecologic care as part of comprehensive gender-affirming care.',
                        'Testosterone is not contraception, and estradiol is not contraception. Pregnancy is possible even when periods have stopped or semen volume has fallen; if you need contraception, discuss a reliable method with a clinician. A 2024 study of 52 transmasculine people on testosterone who had no periods found signs of recent ovulation in 17 (33%), and this was not significantly linked to duration, testosterone level or type of testosterone.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Estradiol is not contraception and testosterone is not contraception. A stopped period, lower semen volume or a change in desire proves nothing about fertility. Arrange fertility storage before treatment if you might want children, and ask about contraception separately.',
                },
            ],
        },
        {
            id: 'red-flags',
            title: 'Stop and get help now',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'For any of these, go to an emergency department or call your local emergency number. Do not drive yourself: ask someone else to take you, or call an ambulance. Say exactly which hormones you take and how much. It changes what the doctors look for, and they need the truth far more than they care where the medicine came from.',
                },
                {
                    type: 'ul',
                    items: [
                        'One calf or one leg that is swollen, painful, warm or red. This can be a clot in a vein.',
                        'Sudden shortness of breath, a sharp chest pain that is worse on breathing in, coughing up blood, or fainting. This can be a clot in the lung.',
                        'A drooping face, weakness or numbness on one side, slurred speech, sudden confusion, or a sudden severe headache. This can be a stroke. Note the time the symptoms began; it matters for treatment.',
                        'Pressure in the chest that spreads to the arm or jaw.',
                        'Sudden loss of vision or double vision.',
                        'Yellow eyes or skin, dark urine, pale stools, or pain under the right ribs with nausea that does not pass. This can be liver injury.',
                        'A racing or irregular heartbeat with marked muscle weakness while on spironolactone. This can be high potassium.',
                        'Swollen lips, tongue or throat, hives, or wheezing after a dose. This is an allergic reaction, for example to the oil in a capsule or an injection.',
                        'Coughing, difficulty breathing or a tight throat within minutes of an oil injection.',
                        'An injection site that is hot and swollen with spreading redness, pus or a fever.',
                        'A high fever with chills, redness around an injection site that spreads quickly, pus, throbbing pain, or a change in alertness. This can be a severe infection.',
                        'Severe or lasting pain in the belly, a belly that is rigid to the touch, repeated vomiting, or blood in the stool.',
                        'Several days with almost no sleep and racing thoughts, hearing or seeing things that are not there, or thoughts of ending your life.',
                        'A positive pregnancy test while on testosterone.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Not an emergency, and still a reason to see a doctor within days: headaches that get steadily worse over weeks, a slow change in vision, hearing or sense of smell, or a first seizure. On cyproterone these need a brain scan.',
                },
                {
                    type: 'warn',
                    kind: 'tip',
                    text: 'The record of doses in this app is exactly what an emergency doctor will ask for. Showing it saves time.',
                },
            ],
        },
        {
            id: 'evidence-clots',
            title: 'Why the kind of estrogen and the route matter for clots',
            level: 'extended',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'A cohort study in the United States found more clots in veins among transfeminine people than among cis men: 4.1 extra cases per 1000 people after 2 years and 16.7 per 1000 after 8 years. The gap widened with time.',
                        'A study of menopausal women in two British databases found that estrogen tablets raised the odds of a clot by 58%, while patches and gels did not raise them at all (odds ratio 0.93). Among tablets, estradiol carried less risk than conjugated estrogens.',
                        'A laboratory study in trans women showed why the molecule matters. Ethinylestradiol made the blood strongly resistant to activated protein C, one of its own brakes on clotting. Estradiol by mouth or through the skin had only a small effect.',
                        'In a Dutch follow-up of mortality, current use of ethinylestradiol went with a threefold risk of death from cardiovascular disease.',
                        'A 2024 meta-analysis of 22 studies found trans women had higher rates of stroke (relative risk 1.3) and venous clots (2.2) than cis men, with no clear difference in heart attacks; trans men had higher rates of stroke (1.3) and clots (1.4) than cis women. Overall, cardiovascular disease was about 40% more common in transgender people than in cisgender people of the same birth sex.',
                    ],
                },
                {
                    type: 'p',
                    text: 'This is the basis for three WPATH statements: do not use ethinylestradiol, prefer estradiol to conjugated estrogens, and prefer the skin route over the age of 45 or after a previous clot. Smoking, a previous clot, an inherited clotting disorder, and long periods without moving, such as after an operation, add to the risk.',
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: 'The menopause data come from older cis women on lower doses. They show the direction of the effect, and they do not give its size for a young trans woman. Nobody has yet measured which estradiol level begins to add risk.',
                },
            ],
        },
        {
            id: 'evidence-dose',
            title: 'Why more is not better',
            level: 'extended',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Breast growth by estradiol level, in the study of 229 trans women split into four groups from lowest level to highest: 3.6, 3.2, 4.4 and 3.6 cm. There is no upward trend.',
                        'A 2021 review concluded that higher estradiol with suppressed testosterone has not been shown to improve breast development or body composition, and that keeping testosterone suppressed is what matters. It did find higher bone density at higher estradiol levels.',
                        'Cyproterone at 10, 25, 50 and 100 mg a day gave testosterone levels of 0.9, 0.9, 1.1 and 0.9 nmol/L. Prolactin rose with the dose and the “good” HDL cholesterol fell.',
                        'A review of injectable estradiol found that the doses in the guidelines push levels above the physiological range for much of the cycle.',
                        'A 2025 randomised trial of 63 people compared estradiol with spironolactone 100 mg a day or cyproterone 12.5 mg a day for six months. There was no difference in breast size, although cyproterone suppressed testosterone below 2 nmol/L more often; the authors said the choice should depend on side effects and preference.',
                    ],
                },
                {
                    type: 'p',
                    text: 'The honest summary is that the level giving full feminisation without added complications is not known. Within the range studied, going higher has brought more side effects and no more effect.',
                },
            ],
        },
        {
            id: 'evidence-cyproterone',
            title: 'Cyproterone, meningioma and prolactin',
            level: 'extended',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'A French national study followed women taking high doses of cyproterone. Meningiomas needing surgery or radiotherapy occurred at 23.8 per 100 000 person-years, against 4.5 in women with only slight exposure. After adjustment the risk was 6.6 times higher.',
                        'The risk grew with the total amount taken. Above 60 g in total it was 21.7 times higher. 60 g is 50 mg a day for a little over three years, or 10 mg a day for sixteen.',
                        'A year after stopping, the risk had fallen to 1.8 times.',
                        'Among the transgender participants in that study there were 3 cases in 14 460 person-years, which is 20.7 per 100 000.',
                        'A Dutch clinic found meningiomas in trans women at about 4 times the rate in European women.',
                        'Prolactin roughly doubled on cyproterone in one cohort, from about 9 to about 23 micrograms per litre, and went back to about 10 after cyproterone was stopped.',
                        'A 2026 meta-analysis of 14 high-quality observational studies found cyproterone associated with about 12 times higher odds of meningioma, and depot medroxyprogesterone acetate with about 2.7 times higher odds; no signal was seen for micronised progesterone, levonorgestrel or spironolactone, but the certainty of evidence was limited.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'No dose has been shown to be free of this risk. What the numbers show is a slope: less cyproterone for less time means less risk. That is the reason for using 10 mg and not 50.',
                },
            ],
        },
        {
            id: 'evidence-mood',
            title: 'What the mood studies can and cannot say',
            level: 'extended',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'The review of 20 studies rated most of them at high risk of bias: small, without comparison groups, and mixed up with the effects of other care. It could draw no conclusion about death by suicide.',
                        'The randomised trial of testosterone had 64 participants and ran for 3 months, and everyone knew which group they were in. The depression score fell by 5.6 points on a 27-point scale compared with waiting.',
                        'A two-year study of 315 young people found falling depression and anxiety and rising life satisfaction. Two participants died by suicide during it. Hormones help and they are not a cure for everything.',
                        'The testosterone trial that produced hypomania used 600 mg a week in cis men. It says what an overdose can do, not what a usual dose does.',
                    ],
                },
                {
                    type: 'p',
                    text: 'We looked for and did not find a study of mood against day-to-day swings in hormone level in trans people, or a cohort study of mania at usual gender-affirming doses. What this guide says on both rests on pharmacology and clinical caution, and it may change.',
                },
            ],
        },
        {
            id: 'long-term',
            title: 'The long run',
            level: 'extended',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Bones need sex hormones. In the first year of treatment, bone breakdown markers fell in trans women on estradiol. A 2026 systematic review and meta-analysis found femoral neck bone density was maintained in trans women on hormones, while fat mass rose and fat-free mass fell, and called for long-term bone and muscle monitoring as trans women age. The danger is having neither hormone, which is why nobody should go without both after gonad removal.',
                        'Breasts: follow the breast screening offered to cis women where you live.',
                        'Fertility: discuss storage before starting. Hormone therapy is not birth control, in either direction.',
                        'Heart and vessels: the same US cohort found more ischaemic strokes among transfeminine people who started estrogen during follow-up. A 2024 meta-analysis found higher rates of stroke and clots in both trans women and trans men, while a 2025 matched cohort of 6,251 trans men on testosterone found no clear increase in cardiovascular events over five years; blood pressure, smoking and cholesterol matter more as the years pass.',
                        'Metabolic health: a 2024 cohort of transgender veterans found metabolic syndrome scores rose most in transmasculine people on testosterone and least in transfeminine people on estradiol; weight, blood pressure, blood sugar and cholesterol are worth routine checks.',
                        'Blood on testosterone: the chance of a hematocrit above 0.50 was 10% after one year and 38% after ten, so the test stays useful for life.',
                        'Keep having blood tests once or twice a year for as long as you take hormones.',
                    ],
                },
            ],
        },
        {
            id: 'limits',
            title: 'What this guide does not know',
            level: 'extended',
            blocks: [
                {
                    type: 'ul',
                    items: [
                        'Most of the research comes from clinics in Europe and the United States, where doses are supervised and blood is tested. Self-managed regimens, and the products people buy for them, have hardly been studied.',
                        'Many common experiences, such as breast-bud pain, crying more easily or feeling worse at the end of an injection cycle, have never been measured in a trial.',
                        'Averages do not describe you. A side effect that 2% of people get is the whole story for those 2%.',
                        'Guidelines change. This text was written in December 2026 from the sources below.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'note',
                    text: 'If something here disagrees with what a clinician who knows you has said, the clinician has information this page does not.',
                },
            ],
        },
        {
            id: 'sources',
            title: 'Sources',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Guidelines and product labels:',
                },
                {
                    type: 'ul',
                    items: [
                        'Coleman E, et al. Standards of Care for the Health of Transgender and Gender Diverse People, Version 8. Int J Transgend Health. 2022;23(Suppl 1):S1-S259. PMID 36238954.',
                        'Hembree WC, et al. Endocrine Treatment of Gender-Dysphoric/Gender-Incongruent Persons: An Endocrine Society Clinical Practice Guideline. J Clin Endocrinol Metab. 2017;102(11):3869-3903. PMID 28945902.',
                        'UCSF Gender Affirming Health Program. Guidelines for the Primary and Gender-Affirming Care of Transgender and Gender Nonbinary People: feminizing and masculinizing hormone therapy. transcare.ucsf.edu.',
                        'Prescribing information from DailyMed (dailymed.nlm.nih.gov): EstroGel, Divigel, Vivelle-Dot, Delestrogen, Depo-Estradiol, Prometrium, Aldactone, Lamictal XR, AndroGel 1.62%, Aveed, Depo-Testosterone.',
                        'Summaries of Product Characteristics from the electronic medicines compendium (medicines.org.uk): Oestrogel Pump-Pack, Androcur 50 mg tablets.',
                        'ASRM Practice Committee. Transgender and gender-diverse care: a committee opinion. Fertil Steril. 2026;126(2):294-311. PMID 42248745.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Breast:',
                },
                {
                    type: 'ul',
                    items: [
                        'de Blok CJM, et al. Breast Development in Transwomen After 1 Year of Cross-Sex Hormone Therapy. J Clin Endocrinol Metab. 2018;103(2):532-538. PMID 29165635.',
                        'Wierckx K, et al. Clinical review: Breast development in trans women receiving cross-sex hormones. J Sex Med. 2014;11(5):1240-1247. PMID 24618412.',
                        'Nolan BJ, Cheung AS. Relationship Between Serum Estradiol Concentrations and Clinical Outcomes in Transgender Individuals Undergoing Feminizing Hormone Therapy. Transgend Health. 2021;6(3):125-131. PMID 34414268.',
                        'Braunstein GD. Clinical practice. Gynecomastia. N Engl J Med. 2007;357(12):1229-1237. PMID 17881754.',
                        'de Blok CJM, et al. Frequency and outcomes of benign breast biopsies in trans women. Breast. 2021;57:118-122. PMID 33831630.',
                        'de Blok CJM, et al. Breast cancer risk in transgender people receiving hormone treatment. BMJ. 2019;365:l1652. PMID 31088823.',
                        'Corso G, et al. Risk and incidence of breast cancer in transgender individuals: a systematic review and meta-analysis. Eur J Cancer Prev. 2023;32(3):207-214. PMID 36789830.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Mood and sleep:',
                },
                {
                    type: 'ul',
                    items: [
                        'Baker KE, et al. Hormone Therapy, Mental Health, and Quality of Life Among Transgender People: A Systematic Review. J Endocr Soc. 2021;5(4):bvab011. PMID 33644622.',
                        'Nolan BJ, et al. Early Access to Testosterone Therapy in Transgender and Gender-Diverse Adults Seeking Masculinization: A Randomized Clinical Trial. JAMA Netw Open. 2023;6(9):e2331919. PMID 37676662.',
                        'Chen D, et al. Psychosocial Functioning in Transgender Youth after 2 Years of Hormones. N Engl J Med. 2023;388(3):240-250. PMID 36652355.',
                        'Pope HG Jr, et al. Effects of supraphysiologic doses of testosterone on mood and aggression in normal men. Arch Gen Psychiatry. 2000;57(2):133-140. PMID 10665615.',
                        'Defreyne J, et al. No correlation between serum testosterone levels and state-level anger intensity in transgender people. Horm Behav. 2019;110:29-39. PMID 30822410.',
                        'Nolan BJ, Liang B, Cheung AS. Efficacy of Micronized Progesterone for Sleep: A Systematic Review and Meta-analysis. J Clin Endocrinol Metab. 2021;106(4):942-951. PMID 33245776.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Testosterone blockers:',
                },
                {
                    type: 'ul',
                    items: [
                        'Kuijpers SME, et al. Toward a Lowest Effective Dose of Cyproterone Acetate in Trans Women. J Clin Endocrinol Metab. 2021;106(10):e3936-e3945. PMID 34125226.',
                        'Weill A, et al. Use of high dose cyproterone acetate and risk of intracranial meningioma in women. BMJ. 2021;372:n37. PMID 33536184.',
                        'Nota NM, et al. The occurrence of benign brain tumours in transgender individuals during cross-sex hormone treatment. Brain. 2018;141(7):2047-2054. PMID 29688280.',
                        'Defreyne J, et al. Transient Elevated Serum Prolactin in Trans Women Is Caused by Cyproterone Acetate Treatment. LGBT Health. 2017;4(5):328-336. PMID 28880825.',
                        'Hayes H, et al. The Utility of Monitoring Potassium in Transgender, Gender Diverse, and Nonbinary Individuals on Spironolactone. J Endocr Soc. 2022;6(11):bvac133. PMID 36267595.',
                        'Wilde B, et al. Bicalutamide-Induced Hepatotoxicity in a Transgender Male-to-Female Adolescent. J Adolesc Health. 2024;74(1):202-204. PMID 37791922.',
                        'Burgener K, et al. Bicalutamide does not raise transaminases clinically significantly compared to alternative anti-androgen regimens among transfeminine adolescents and young adults: A retrospective cohort study. Int J Transgend Health. 2025;27(1):503-512. PMID 41625007.',
                        'Angus LM, et al. Effect of Spironolactone and Cyproterone Acetate on Breast Growth in Transgender People: A Randomized Clinical Trial. J Clin Endocrinol Metab. 2025;110(6):e1874-e1884. PMID 39288020.',
                        'Hudelist B, et al. Progestogen use and the risk of intracranial meningioma: a systematic review and meta-analysis. EClinicalMedicine. 2026;92:103791. PMID 41732194.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Clots, heart and blood:',
                },
                {
                    type: 'ul',
                    items: [
                        'Getahun D, et al. Cross-sex Hormones and Acute Cardiovascular Events in Transgender Persons. Ann Intern Med. 2018;169(4):205-213. PMID 29987313.',
                        'Vinogradova Y, et al. Use of hormone replacement therapy and risk of venous thromboembolism. BMJ. 2019;364:k4810. PMID 30626577.',
                        'Toorians AW, et al. Venous thrombosis and changes of hemostatic variables during cross-sex hormone treatment in transsexual people. J Clin Endocrinol Metab. 2003;88(12):5723-5729. PMID 14671159.',
                        'Asscheman H, et al. A long-term follow-up study of mortality in transsexuals receiving treatment with cross-sex hormones. Eur J Endocrinol. 2011;164(4):635-642. PMID 21266549.',
                        'Madsen MC, et al. Erythrocytosis in a Large Cohort of Trans Men Using Testosterone. J Clin Endocrinol Metab. 2021;106(6):1710-1717. PMID 33599731.',
                        'Vlot MC, et al. Gender-Affirming Hormone Treatment Decreases Bone Turnover in Transwomen and Older Transmen. J Bone Miner Res. 2019;34(10):1862-1872. PMID 31099910.',
                        'van Zijverden LM, et al. Cardiovascular disease in transgender people: a systematic review and meta-analysis. Eur J Endocrinol. 2024;190(2):S13-S24. PMID 38302717.',
                        'Bonnet F, et al. Testosterone therapy and the risk of atrial fibrillation, venous thromboembolism and cardiovascular events in cis men with hypogonadism and trans men. Eur J Endocrinol. 2025;193(3):374-382. PMID 40924869.',
                        'Scala A, et al. Risk of erythrocytosis in transgender individuals undergoing testosterone therapy: a systematic review. Minerva Endocrinol (Torino). 2024;49(2):205-216. PMID 39028210.',
                        'Liu J, et al. Diagnosis, management, and outcomes of drug-induced erythrocytosis: a systematic review. Blood Adv. 2025;9(9):2108-2118. PMID 39913688.',
                        "Brown A, et al. The effects of gender affirming hormone treatment on transgender women's musculoskeletal health: A systematic review and meta-analysis. Int J Transgend Health. 2026;27(6):3271-3298. PMID 43054847.",
                        'Hashemi L, et al. Gender-Affirming Hormone Treatment and Metabolic Syndrome Among Transgender Veterans. JAMA Netw Open. 2024;7(7):e2419696. PMID 38954413.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Routes and doses:',
                },
                {
                    type: 'ul',
                    items: [
                        'Price TM, et al. Single-dose pharmacokinetics of sublingual versus oral administration of micronized 17 beta-estradiol. Obstet Gynecol. 1997;89(3):340-345. PMID 9052581.',
                        'Doll E, et al. Pharmacokinetics of Sublingual Versus Oral Estradiol in Transgender Women. Endocr Pract. 2022;28(3):237-242. PMID 34781041.',
                        'Rothman MS, et al. The Use of Injectable Estradiol in Transgender and Gender Diverse Adults: A Scoping Review of Dose and Serum Estradiol Levels. Endocr Pract. 2024;30(9):870-878. PMID 38782202.',
                        'Herndon JS, et al. Comparison of the Subcutaneous and Intramuscular Estradiol Regimens as Part of Gender-Affirming Hormone Therapy. Endocr Pract. 2023;29(5):356-361. PMID 36868378.',
                        'Spratt DI, et al. Subcutaneous Injection of Testosterone Is an Effective and Preferred Alternative to Intramuscular Injection. J Clin Endocrinol Metab. 2017;102(7):2349-2355. PMID 28379417.',
                        'Irwig MS, Childs K, Hancock AB. Effects of testosterone on the transgender male voice. Andrology. 2017;5(1):107-112. PMID 27643399.',
                        'Wierckx K, et al. Short- and long-term clinical skin effects of testosterone treatment in trans men. J Sex Med. 2014;11(1):222-229. PMID 24344810.',
                        'Cortez S, et al. Effectiveness and Safety of Different Estradiol Regimens in Transgender Females: A Randomized Controlled Trial. J Endocr Soc. 2024;8(8):bvae108. PMID 38962490.',
                        'Misakian AL, et al. Injectable Estradiol Use in Transgender and Gender-Diverse Individuals throughout the United States. J Clin Endocrinol Metab. 2025;110(9):e2898-e2907. PMID 39797602.',
                        'Winston-McPherson GN, et al. Estradiol Concentrations for Adequate Gender-Affirming Feminizing Therapy: A Systematic Review. LGBT Health. 2025;12(7):477-489. PMID 40552461.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Liver, bleeding, fertility and interactions:',
                },
                {
                    type: 'ul',
                    items: [
                        'Glintborg D, et al. Management of endocrine disease: optimal feminizing hormone treatment in transgender people. Eur J Endocrinol. 2021;185:R49-R63. PMID 34081614.',
                        'Tangpricha V, den Heijer M. Oestrogen and anti-androgen therapy for transgender women. Lancet Diabetes Endocrinol. 2017;5:291-300. PMID 27916515.',
                        "T'Sjoen G, et al. Endocrinology of Transgender Medicine. Endocr Rev. 2019;40:97-117. PMID 30307546.",
                        'Zucker R, et al. Minimizing Venous Thromboembolism in Feminizing Hormone Therapy: Applying Lessons From Cisgender Women and Previous Data. Endocr Pract. 2021;27:621-625. PMID 33819637.',
                        'Lai TC, et al. Fertility Counseling for Transgender Adolescents: A Review. J Adolesc Health. 2020;66:658-665. PMID 32115323.',
                        'Chen D, et al. Fertility Preservation for Transgender Adolescents. J Adolesc Health. 2017;61:120-123. PMID 28363716.',
                        'da Silva ED, et al. Persistent vaginal bleeding during gender-affirming hormone therapy in transgender men. J Endocrinol Invest. 2024;47:2053-2060. PMID 38300501.',
                        'Grimstad FW, et al. Management of breakthrough bleeding in transgender and gender diverse individuals on testosterone. Am J Obstet Gynecol. 2024;231:534.e1-534.e11. PMID 38876414.',
                        'Schwartz AR, et al. Approaches to Vaginal Bleeding and Contraceptive Counseling in Transgender and Gender Nonbinary Patients. Obstet Gynecol. 2019;134:81-90. PMID 31188325.',
                        'Smith J, et al. BASHH best practice statement on the management of testosterone-associated vulvovaginitis. Int J STD AIDS. 2026;37(9):984-994. PMID 42298790.',
                        'Asseler JD, et al. One-third of amenorrheic transmasculine people on testosterone ovulate. Cell Rep Med. 2024;5(3):101440. PMID 38402622.',
                        'Maiorano MFP, et al. Fertility preservation for transgender and non-binary individuals: a systematic review and thematic synthesis of clinical, psychosocial, and structural challenges. Hum Fertil (Camb). 2025;28(1):2527383. PMID 41378696.',
                        'Senneker T. Drug-drug interactions between gender-affirming hormone therapy and antiretrovirals for treatment/prevention of HIV. Br J Clin Pharmacol. 2024;90(10):2366-2382. PMID 38866600.',
                    ],
                },
            ],
        },
    ],
};

export default EN;
