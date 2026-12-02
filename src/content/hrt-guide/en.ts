import type { GuideContent } from '../guide/types';

const EN: GuideContent = {
    title: 'HRT medicines, effects and safety',
    contentsLabel: 'On this page',
    disclaimerTitle: 'Disclaimer',
    disclaimer: [
        'This guide is educational material, not medical advice, and it does not replace a doctor, pharmacist or nurse. It will not tell you what dose to start at, or how to raise it on your own.',
        'Which medicines exist, their strengths, doses and monitoring all vary by country, brand and your own situation. Follow your prescription and the medicine label; do not start, stop or change a dose because of this guide.',
        'If you have chest pain, trouble breathing, swelling in one leg, a severe headache or changes to your vision, yellowing of the skin, thoughts of suicide, or hallucinations or mania, call your local emergency services or get medical help right away.',
        'Research on HRT for transgender people is still limited, and much of the advice comes from clinical guidelines, observational studies and case reports. The text tries to say how strong the evidence is; when in doubt, ask the person who prescribed it.',
    ],
    intro: 'This guide is here to save you some wrong turns when you start or continue HRT: first, what the medicine in your hand actually is and how to use it; then, how your body may respond; and last, which situations cannot wait. It does not make medical decisions for you, but it can help you ask clearer questions.',
    basicHeading: 'Basics: be safe first, then take the medicine',
    advancedHeading: 'Going further: how your body responds and what to monitor',
    advancedNote:
        'The sections below go into more detail and suit people who are already taking HRT, watching for changes, or preparing for tests. Most changes can be watched and managed, but emergency signs cannot wait.',
    extendedHeading: 'Going deeper: the evidence, how medicines move through you, and emergencies',
    extendedNote:
        'The last part explains the why, how strong the evidence is, and what to do in an emergency. You do not need to remember every detail; come back to it when you need it.',
    sections: [
        {
            id: 'before-you-start',
            title: 'Before you start: this is not a prescription',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'HRT starts with a prescription and a baseline assessment. Your prescriber will review your health history and family history, and may order a complete blood count, liver and kidney function, lipids and hormone levels before you begin. This guide is for education only; it is not a prescription (PMID 28945902, PMID 27916515).',
                },
                {
                    type: 'ul',
                    items: [
                        'Changes are gradual: skin, body fat, breast or voice changes usually take months to years, not days.',
                        'Some changes may be permanent, such as a lower voice, certain hair growth or breast growth; talk this through before you start (PMID 34081614).',
                        'If you may want children someday, or you are not sure, ask about fertility preservation first, because hormone treatment can affect fertility (PMID 32115323, PMID 28363716).',
                        'Do not start, raise, switch or stop treatment on your own; your prescriber decides the dose and the pace.',
                        'Learn the get-help-now signs early: chest pain, trouble breathing, swelling in one leg, a sudden severe headache or vision changes.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Do not buy medicines on your own, raise your own dose, or stop suddenly. Whether to start, what to use and how much are all for your prescriber to decide; changing things on your own can be dangerous and can make monitoring meaningless.',
                },
                {
                    type: 'p',
                    text: 'Settle the emergency line in your mind before you start: chest pain or trouble breathing, sudden pain and swelling in one leg, a sudden severe headache or changes to your vision, yellowing of the skin or eyes, hallucinations or mania, or thoughts of suicide all mean you should call emergency services or get medical help right away, not wait for your next visit (PMID 34081614).',
                },
            ],
        },
        {
            id: 'forms-overview',
            title: 'Forms of HRT at a glance',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'HRT comes in many forms: oral pills, sublingual tablets, gels, patches and injections, along with anti-androgens, progesterone and testosterone. Which one you use depends on your goals, your health and what your prescriber decides.',
                },
                {
                    type: 'ul',
                    items: [
                        'Oral: swallowed, passes through the gut and liver (first-pass effect); convenient but more liver processing.',
                        'Sublingual or buccal: dissolves under the tongue or in the cheek, partly absorbed into the blood, bypassing some of the liver.',
                        'Gel and patches: absorbed through the skin, bypass the liver first pass, used every day.',
                        'Injections: longer gaps between doses and clearer peaks and troughs, and they need training from a health professional.',
                        'Anti-androgens, progesterone and testosterone: each has its own uses and risks, covered in later sections.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Peaks, troughs and first pass: an oral medicine first passes through the liver, where part of it is broken down, so blood levels rise and fall over the day. Medicine absorbed through the skin has little first-pass effect and stays steadier. Because different products are absorbed differently, you cannot compare milligram numbers directly between them (PMID 27916515, PMID 34081614).',
                },
                {
                    type: 'warn',
                    kind: 'warning',
                    text: 'Doses are not directly interchangeable between products or routes. Changing medicine, route or brand is for your prescriber to decide; do not convert or substitute on your own.',
                },
            ],
        },
        {
            id: 'gel',
            title: 'Gel: the ruler, grams and milligrams',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Gel is an estrogen preparation you spread on your skin, which then absorbs through it. A common estradiol gel strength is 0.06%, which means 1 g of gel holds 0.6 mg of estradiol. With a dosing ruler, half a ruler is about 1.25 g and holds 0.75 mg, and a full ruler is 2.5 g and holds 1.5 mg. Some products use a pump instead; a common pump dose is 1.25 g, holding 0.75 mg.',
                },
                {
                    type: 'math',
                    text: '0.06\\% = 0.6\\,\\text{mg/g} \\qquad 1.25\\,\\text{g} = 0.75\\,\\text{mg} \\qquad 2.5\\,\\text{g} = 1.5\\,\\text{mg}',
                    caption:
                        'Label math: strength, ruler and milligrams. This is not a prescription; your product may differ.',
                },
                {
                    type: 'ul',
                    items: [
                        'Spread it on clean, dry skin such as the upper arm, shoulder or thigh, in the area and order your label describes.',
                        'Wash your hands right after, and let the gel dry before you dress.',
                        'Keep other people, especially children and pets, away from the treated skin.',
                        'Do not apply it to the breasts, the genitals or mucous membranes.',
                        'Alcohol-based gel is flammable; keep it away from open flame and wait until it is fully dry before you go near heat.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Missed dose: do not apply double the next time. If it is close to your next dose, skip the missed one and carry on; if you are not sure, ask your pharmacist.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'The strength, ruler and pump of your product may differ from the numbers above, so your own package and label win every time. Do not double up after a missed dose, and ask your pharmacist or prescriber when you are unsure.',
                },
            ],
        },
        {
            id: 'oral-sublingual',
            title: 'Oral and sublingual',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Oral and sublingual are two different ways to take a tablet. Oral tablets are swallowed and pass through the gut and liver first. Sublingual or buccal tablets sit under the tongue or between the cheek and gum, so the medicine absorbs through the lining of the mouth and bypasses part of that first liver pass. Not every tablet is meant to go under the tongue; check your label.',
                },
                {
                    type: 'ul',
                    items: [
                        'Whether to take it with food or on an empty stomach depends on your label; different products ask for different things.',
                        'Try to take it at the same time each day to keep levels steady.',
                        'Do not crush, split or chew a slow-release tablet; it can release too much at once.',
                        'With sublingual tablets, wait patiently for them to dissolve; do not stir them with your tongue, swallow or drink too soon.',
                        'If you vomit or have diarrhea soon after a dose, absorption may be reduced; ask your pharmacist whether to take it again.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Missed dose: take it as soon as you remember, but if it is nearly time for the next one, skip the missed dose; never take two at once (PMID 27916515, PMID 34081614).',
                },
                {
                    type: 'warn',
                    kind: 'warning',
                    text: 'Do not change a swallowed tablet into a sublingual one on your own, and do not crush a slow-release tablet. Whether to take it under the tongue, with food, and what to do about a missed dose all follow your label and what your prescriber advises.',
                },
            ],
        },
        {
            id: 'patches',
            title: 'Patches',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'A patch is a medicine you stick to your skin, which keeps absorbing through it. Before you apply one, the skin should be clean, dry and free of cuts or irritation, with no lotion or oil.',
                },
                {
                    type: 'ul',
                    items: [
                        'Move to a new site each time instead of always using the same spot; common sites are the lower abdomen, buttocks or outer thigh, per your label.',
                        'Do not apply it to the breasts or breast tissue, or to hairy, creased or frequently rubbed skin.',
                        'Press it down with your palm for a little while so the edges stick.',
                        'Avoid heat: saunas, hot water bottles and long sun exposure can make the medicine release faster.',
                        'If a patch comes off, follow your label; do not cut a patch or stick a fallen one back on.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Skin irritation: the site may get red or itchy, usually mildly. If you get a clear rash, blisters or lasting redness, talk to your prescriber. For a missed patch, follow your label catch-up instructions; do not wear two at once (PMID 34081614).',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Do not cut a patch, do not wear two at once, and do not put one on your breasts. What to do about a fallen or missed patch and skin irritation follows your label; ask your pharmacist when you are unsure.',
                },
            ],
        },
        {
            id: 'injections',
            title: 'Injections',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Injections are a form of HRT with longer gaps between doses and clearer peaks and troughs. They must be taught by a health professional; if you have not been trained, do not inject yourself, and have a doctor or nurse do it (PMID 34081614).',
                },
                {
                    type: 'ul',
                    items: [
                        'Check the strength, volume and needle: products come in different strengths and volumes, so check your prescription and label before each injection.',
                        'Know the difference between intramuscular (IM) and subcutaneous (SubQ): they go in at different depths and sites; do not mix them up, and follow your label and training.',
                        'Stay sterile: wash your hands, clean the skin with alcohol, and never reuse a needle or syringe.',
                        'Rotate sites so you are not always injecting the same spot, which reduces lumps and soreness.',
                        'Aspiration is usually not needed; follow the technique your trainer taught you.',
                        'Put used needles in a sharps box; do not leave them lying around or recap them.',
                    ],
                },
                {
                    type: 'p',
                    text: 'If the injection site becomes red, swollen, hot, painful, hard or turns into an abscess, get medical help. If you get hives, trouble breathing or facial swelling, these can be life-threatening, so call emergency services or get medical help right away. For a missed injection, follow your label catch-up advice and never double up.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Do not inject yourself unless you have been trained. Check strength and volume, keep things sterile, never reuse needles, rotate sites and use a sharps box, all following your prescription, label and training.',
                },
            ],
        },
        {
            id: 'anti-androgens',
            title: 'Anti-androgens',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Anti-androgens lower the effect or level of androgens. Common ones are spironolactone, cyproterone acetate, bicalutamide and GnRH medicines. They carry different risks and monitoring needs; whether to use one, which one and how much are for your prescriber to decide (PMID 28945902).',
                },
                {
                    type: 'ul',
                    items: [
                        'Spironolactone is a diuretic and affects potassium and blood pressure, and it asks a lot of your kidneys; be careful when dehydrated or sweating heavily. Avoid extra potassium and low-sodium salt that contains potassium.',
                        'Cyproterone acetate (CPA) needs watching for the liver, for meningioma and for raised prolactin, and it can affect mood; the risk grows with a high total dose over time (PMID 33536184, PMID 34187864).',
                        'Bicalutamide: the main concern is the liver, so liver function needs monitoring (PMID 34081614).',
                        'GnRH medicines can briefly raise hormone levels at first (a flare) before they fall; they are injections, so watch the injection site, and long-term use may affect bone density (PMID 35509260).',
                    ],
                },
                {
                    type: 'p',
                    text: 'The link between CPA and meningioma is reported in case reports and observational studies, so the evidence is limited, and it relates to dose and how long you take it; get medical help for symptoms like headaches or vision changes. Do not stack several anti-androgens on your own or treat them as something you can freely raise (PMID 33536184).',
                },
                {
                    type: 'warn',
                    kind: 'warning',
                    text: 'Do not stack or raise anti-androgens on your own. Watch potassium and dehydration with spironolactone, the liver and meningioma with CPA, the liver with bicalutamide, and bone density with GnRH; your prescriber arranges the monitoring.',
                },
            ],
        },
        {
            id: 'progesterone',
            title: 'Progesterone',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Progesterone is optional in feminizing HRT. Whether to use it, which kind and how much are for your prescriber to decide. Some people hope it will help mood or sleep, or encourage breast growth, but the evidence for these benefits is limited (PMID 28945902).',
                },
                {
                    type: 'p',
                    text: 'The evidence that progesterone reliably grows breasts is thin. A protocol for a randomized controlled trial has been published, but that paper reports the trial design only and the results have not been published, so this is not a proven finding (PMID 38124194, PMID 36007714).',
                },
                {
                    type: 'ul',
                    items: [
                        'Drowsiness is common, so many people take it at bedtime; if it makes you sleepy during the day, talk to your prescriber about timing, and do not drive or use machines when drowsy.',
                        'Some people notice a strong effect on mood, including feeling low or swinging; write down the changes and tell your prescriber.',
                        'Progesterone can affect liver function, so people with liver disease need extra care and the monitoring your prescriber orders.',
                        'Different progestins (natural progesterone, cyproterone acetate and others) have different risks and side effects, so they cannot be swapped directly.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Progesterone is not contraception. It is not a proven breast-growth medicine and is not a substitute for treatment of mood problems; whether to use it, which kind and how much are for your prescriber to decide.',
                },
            ],
        },
        {
            id: 'testosterone',
            title: 'Testosterone',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Testosterone is used for masculinizing treatment. Common forms are gel, patches and injections. The form, dose and frequency are for your prescriber to decide, and different products cannot be swapped directly (PMID 28709177, PMID 28945902).',
                },
                {
                    type: 'ul',
                    items: [
                        'Masculinizing changes are gradual: oilier skin, more body hair, a lower voice and periods stopping usually take months to a year, and people differ a lot.',
                        'A lower voice is usually permanent; once it happens it rarely returns to how it was, while some changes like muscle and hair shift slowly over time.',
                        'Gel can transfer: keep the treated skin away from other people, especially children and partners, and wash your hands after applying.',
                        'It can raise your red blood cell count (making blood thicker), which needs regular blood tests, and can affect blood pressure, blood fats and the liver, and may worsen acne or sleep apnea.',
                        'Periods stopping does not mean you cannot get pregnant: testosterone is not a contraceptive.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Testosterone can raise your hematocrit, so your blood count is checked regularly (PMID 39913688); talk to your prescriber about acne or sleep apnea. Get medical help right away for chest pain, shortness of breath or swelling in one leg.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Testosterone is not contraception; your periods stopping does not mean you cannot get pregnant. Watch for gel transfer, know that voice changes are usually permanent, keep an eye on your red blood cell count, and let your prescriber set the form and dose.',
                },
            ],
        },
        {
            id: 'missed-overdose',
            title: 'Missed doses and overdose',
            level: 'basic',
            blocks: [
                {
                    type: 'p',
                    text: 'Missing a dose is common; do not panic and do not take double the next time. The basic rule is to take it as soon as you remember, but if it is close to your next dose, skip the missed one and carry on.',
                },
                {
                    type: 'ul',
                    items: [
                        'Do not double up: taking two at once does not make up for the missed one and can push your levels too high and worsen side effects.',
                        'Skip when close: if it is nearly time for the next dose, it is safer to skip the missed one.',
                        'Check your label: different medicines and forms have different catch-up rules, written on your label.',
                        'Ask a pharmacist when unsure: ask rather than guess.',
                    ],
                },
                {
                    type: 'p',
                    text: 'Signs of overdose differ by medicine and can include nausea, vomiting, dizziness, drowsiness, a racing heart or worse hormone-related symptoms. If you take clearly too much, or a child or pet comes into contact with the medicine, call a poison center or get medical help right away, and bring the box or packaging (PMID 28945902).',
                },
                {
                    type: 'warn',
                    kind: 'warning',
                    text: 'After a missed dose, do not double up; if it is close to the next dose, skip it, and ask a pharmacist when unsure. If you take too much or a child touches it, bring the packaging and get medical help or call emergency services right away.',
                },
            ],
        },
        {
            id: 'breast',
            title: 'Breast growth and breast safety',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'Breast growth is one of the most anticipated changes of feminizing HRT. The earliest change is a breast bud under the areola, which may appear before other changes and often comes with tenderness or soreness. As tissue grows you may feel a firm, lump-like nodule, sometimes like a firm disc or small plate, and the two sides may grow at different speeds or to different sizes. These are usually part of the development process, but a lump that persists or changes still needs checking.',
                },
                {
                    type: 'p',
                    text: 'Tanner stages were written for cisgender girls in puberty and do not describe the breasts of trans women well; the BREST scale (Breast Response to Estrogenic Stimulation in Transwomen) was made specifically for trans women (PMID 33559998). Growth is usually limited: the median cup size in the study was below an A, the range is wide, and many people still feel satisfied with the result (PMID 39150977).',
                },
                {
                    type: 'ul',
                    items: [
                        'Do not massage or rub the breasts hard: there is no evidence this helps them grow, and it can cause pain or injury.',
                        'Tenderness, one side growing ahead of the other, and a firm nodule are common early on and usually settle with time; but if a lump feels fixed, hard, stuck to the skin or keeps growing, have it checked (PMID 31099174).',
                        'Keep track of changes in size, symmetry, tenderness and lumps; this helps you and your prescriber follow progress.',
                        'The evidence that progesterone promotes breast growth is still insufficient, so it is not a proven finding (PMID 38124194).',
                    ],
                },
                {
                    type: 'p',
                    text: 'Imaging: whether you need an ultrasound or a mammogram depends on your age, how long you have used hormones and your risk factors, not simply on being on hormones. The absolute risk of breast cancer in trans women is still low but not zero; risk rises with years of estrogen use but remains lower than in cisgender women, while higher than in cisgender men (PMID 31088823, PMID 36792271, PMID 38262089).',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'The absolute risk of breast cancer is low, but a lump, nipple discharge, skin dimpling or pain that does not settle is not something to judge on your own; a doctor should assess it. Whether and how often you need an ultrasound or mammogram is for your prescriber or doctor to decide, based on your age, years of hormone use and family history.',
                },
            ],
        },
        {
            id: 'mood',
            title: 'Mood and depression',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'The link between hormones and mental health is complicated. A systematic review found that, on average, hormone therapy was associated with better quality of life and lower depression and anxiety, but the certainty is limited, the risk of bias is high, samples are small, and it is often mixed with other support; it is not a treatment for depression (PMID 33644622).',
                },
                {
                    type: 'p',
                    text: 'In the first months after starting, mood can swing noticeably: some people feel calmer, while others may briefly feel more sensitive or low. Write these changes down and tell your prescriber, especially if you already have a history of mood or mental health problems (PMID 34081614, PMID 28945902).',
                },
                {
                    type: 'ul',
                    items: [
                        'Keep track of changes in mood, sleep, energy and interest, and when they start and how long they last.',
                        'If feeling low lasts more than two weeks, clearly affects your life or work, or brings hopelessness or thoughts of hurting yourself, ask for help; do not carry it alone.',
                        'Thoughts of suicide are an emergency; do not wait for your next visit. Call emergency services or a helpline, or have someone go with you to the emergency department.',
                        'Do not stop or change your dose on your own because of mood swings; talk through any change with your prescriber.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Thoughts of suicide are not something to think yourself out of; get help right away. Hormone therapy is not a treatment for depression; whether to continue, adjust or add psychiatric help is for your prescriber and a mental health clinician to decide together.',
                },
            ],
        },
        {
            id: 'mania-psychosis-sleep',
            title: 'Mania, psychosis and sleep',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'Mania or psychosis triggered by hormones is rare and mostly comes from case reports, so it is not a common side effect. People with a personal or family history of bipolar disorder may be more easily tipped into it, so watch closely around the time you start or change treatment (PMID 9106383, PMID 41425818, PMID 38746078).',
                },
                {
                    type: 'p',
                    text: 'Signs of mania or psychosis include needing far less sleep yet feeling full of energy, racing thoughts, an unusually inflated sense of yourself, impulsive or reckless behavior, and hallucinations or delusions. These are not just a bad mood; go to a psychiatric service or an emergency department right away (PMID 28945902).',
                },
                {
                    type: 'ul',
                    items: [
                        'Sleeping much less but feeling full of energy, talking non-stop, or plans that are unrealistically grand, reckless spending or dangerous acts mean you should get help at once.',
                        'Hearing or seeing things others do not (hallucinations) or firmly believing things that are not real (delusions) are emergency signs.',
                        'Drowsiness is more common, and it may come from progesterone, some anti-androgens, or sleep apnea that has been made worse.',
                        'Do not drive or use machines when drowsy; write down when the drowsiness happens and tell your prescriber.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Mania and psychosis are emergencies: if you sleep far less but feel full of energy, or have racing thoughts, grandiosity, impulsive behavior, hallucinations or delusions, go to a psychiatric service or emergency department right away; do not stop your medicine or wait for it to pass. For drowsiness, avoid driving while sleepy and talk to your prescriber about the cause.',
                },
            ],
        },
        {
            id: 'vte',
            title: 'Blood clots in the veins (VTE)',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'Deep vein thrombosis (DVT) and pulmonary embolism (PE) together are called venous thromboembolism (VTE), and they are a risk of feminizing HRT that deserves real attention. Possible signs are sudden swelling, pain, redness or warmth in one leg (DVT), and sudden shortness of breath, chest pain, coughing up blood or fainting (PE) (PMID 37816389, PMID 36539066).',
                },
                {
                    type: 'p',
                    text: 'Risk factors include smoking, obesity, recent surgery or a broken bone, long travel, long periods in bed or not moving, a past clot or family history of clots, age and certain other conditions. Transdermal estrogen (gel or patches) may carry a lower clot risk than oral estrogen, but it is not zero, so it is not risk-free (PMID 33819637, PMID 38795871, PMID 28945902).',
                },
                {
                    type: 'ul',
                    items: [
                        'If one leg suddenly swells, hurts, turns red or feels warm, do not massage or rub it; call emergency services or go to a hospital right away.',
                        'Sudden shortness of breath, chest pain, coughing up blood or fainting can be life-threatening; call emergency services immediately.',
                        'Smoking raises the risk a lot, and quitting is one of the most effective things you can do.',
                        'Around surgery, long travel or long periods in bed the risk is higher, so discuss prevention with your prescriber or doctor ahead of time.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'VTE is an emergency: if one leg swells with pain and warmth, or you have sudden shortness of breath, chest pain, coughing up blood or fainting, call emergency services or get medical help right away. Do not massage or apply heat to the leg, and do not wait for your next visit. Transdermal estrogen may be lower risk, but it is not zero.',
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
                    text: 'Estrogen and some anti-androgens are processed mainly through the liver, so the liver is an organ to monitor. Early liver problems often cause no symptoms; when symptoms do appear they can include yellowing of the skin or eyes (jaundice), dark urine, pale stools, pain in the upper right of the belly, nausea, tiredness or itchy skin (PMID 27916515, PMID 34081614).',
                },
                {
                    type: 'ul',
                    items: [
                        'Jaundice, dark urine, pale stools or lasting pain in the upper right of the belly should be checked by a doctor with liver tests.',
                        'Alcohol adds load to the liver; talk with your prescriber about how much is safe for you while on treatment, and be extra careful if you have liver disease.',
                        'Gallbladder: estrogen may raise the risk of gallstones; if you get pain in the upper right or upper middle of the belly (especially after eating), nausea or fever, get medical help.',
                        'Cyproterone acetate (CPA) and bicalutamide ask more of the liver, so people on these need closer liver monitoring as their prescriber orders (PMID 28945902).',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Jaundice, dark urine, pale stools, pain in the upper right of the belly, nausea, tiredness or itchy skin should be checked with liver tests, not shrugged off. How often and which liver tests you need is for your prescriber to arrange, and your alcohol intake is worth discussing with them too.',
                },
            ],
        },
        {
            id: 'prolactin-meningioma',
            title: 'Prolactin and meningioma',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'High-dose, long-term use of cyproterone acetate (CPA) has been linked to a higher risk of intracranial meningioma. This link comes mainly from observational and cohort studies, so the evidence is limited; whether other progestogens carry a similar link is also being studied (PMID 33536184, PMID 34187864, PMID 38537944).',
                },
                {
                    type: 'p',
                    text: 'Early signs of a meningioma can be neurological: a new headache, changes to your vision, seizures or hearing loss should be checked by a doctor promptly rather than watched and waited on.',
                },
                {
                    type: 'ul',
                    items: [
                        'A headache together with vision changes, a seizure or hearing loss needs a neurological assessment soon; do not treat it as an ordinary headache.',
                        'Prolactin: your doctor may monitor prolactin while you are on medicines like CPA. One study found no rise in trans women treated with estradiol plus spironolactone; that finding applies to that regimen, not to every medicine or every person (PMID 29708436).',
                        'Do not stop your medicine or panic on your own; talk to your prescriber about whether to adjust, consider alternatives or arrange imaging.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'The evidence on meningioma is limited, but a headache with vision changes, a seizure or hearing loss is a neurological sign that needs prompt medical review. Whether to keep taking CPA, switch medicines or get imaging is for your prescriber to decide from your dose, how long you have taken it and your symptoms; do not stop on your own.',
                },
            ],
        },
        {
            id: 'cardio-metabolic-bone',
            title: 'Heart, metabolism and bone',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'Hormone therapy changes some cardiovascular and metabolic markers, and it affects bone. The things to watch are blood pressure, weight, swelling, lipids and blood glucose, not a single lab result. Most changes are modest, the studies are mostly observational, and individual variation is wide (PMID 35282421, PMID 28709177).',
                },
                {
                    type: 'p',
                    text: 'Testosterone may raise hematocrit (PMID 39913688) and lower HDL (the good cholesterol); estrogen may raise blood pressure or triglycerides. These associations do not mean the change will happen to you, and they do not prove that hormones cause a cardiovascular event, but the trend is worth reviewing with your prescriber (PMID 28709177, PMID 35282421).',
                },
                {
                    type: 'ul',
                    items: [
                        'Check your blood pressure at home now and then, and keep track of weight and swelling in the ankles or lower legs; tell your prescriber if either gets clearly worse in a short time.',
                        'How often you need lipids, glucose or HbA1c checks is for your prescriber to arrange, based on your age, weight, family history and treatment.',
                        'Bone needs enough sex hormone, calcium and vitamin D, plus weight-bearing activity such as walking, stairs and strength training. If you are on a low dose for a long time, have had your gonads removed or have other fracture risks, your doctor may arrange a DEXA bone density scan (PMID 35509260, PMID 35282421).',
                        'Do not stop your hormones on your own because you are worried about cardiovascular risk: stopping suddenly can also reduce bone density and bring back symptoms and mood problems. Any change should be discussed with your prescriber (PMID 28945902).',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Chest pain, sudden shortness of breath, swelling or pain in one leg, or fainting means calling emergency services right away; do not wait for a routine visit. The cardiovascular and bone effects of hormone therapy need long-term follow-up. Whether to adjust your dose, add tests or use other medicines is for your prescriber to decide, and you should not stop or add medicines on your own.',
                },
            ],
        },
        {
            id: 'skin-sites',
            title: 'Skin and application sites',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'Skin and injection site reactions are common, and most are local and manageable. Gel can cause redness, dryness, stinging or allergy where it is applied; patches can leave redness, itching or mild burning; injections can cause pain, bruising or a firm lump, and a few become infected or form an abscess. Follow your product label for how to apply and care for the site (PMID 34081614).',
                },
                {
                    type: 'ul',
                    items: [
                        'Rotate sites as your label says, and do not keep using the same spot. When you move a patch, avoid skin that is still red or has just had a patch on it.',
                        'Apply gel to clean, dry skin, wash your hands afterwards, and let it dry fully before dressing. If your skin is dry or sensitive, a fragrance-free moisturizer can help, but do not put it on the application site where it can affect absorption.',
                        'For injections, clean the skin, use a new needle and follow the technique you were taught; do not keep using the same spot, and avoid an area once a firm lump appears.',
                        'If you form scars easily, tell your prescriber; repeated injections over time can leave dark marks or scars.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'If redness around an injection site spreads quickly, feels hot, throbs, drains pus or comes with fever, it may be an infection or abscess; seek same-day urgent care and do not squeeze it. Hives, swelling of the lips or throat, or trouble breathing are signs of a severe allergic reaction; call emergency services immediately.',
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
                    text: 'Libido varies: some people notice more desire, some less, and some no change. Feminizing hormone therapy can make erections less frequent or less firm and reduce ejaculate and semen volume; testosterone therapy can cause vaginal dryness, pain with penetration or bleeding. These changes are not always reversible, and they say nothing about your worth or attractiveness (PMID 34081614, PMID 28945902).',
                },
                {
                    type: 'p',
                    text: 'For vaginal dryness and pain with sex, water-based or silicone-based lubricant and moisturizers can help. If dryness or pain persists or is severe, talk with a clinician about the cause and options, and avoid washes or products with irritants.',
                },
                {
                    type: 'p',
                    text: 'Fertility: estrogen and testosterone can suppress fertility, but they do not reliably make anyone sterile. If you might want children, or are not sure, get fertility counseling before starting treatment and ask about sperm, egg or embryo freezing. Fertility may recover after stopping, but it may not fully recover (PMID 32115323, PMID 28363716).',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Testosterone is not contraception, and estrogen is not contraception. Even if periods stop, semen volume falls or desire changes, pregnancy is still possible; discuss reliable contraception with a clinician if you need it. Fertility preservation is best arranged before hormone treatment starts, while more options are usually available.',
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
                    text: 'In trans men on testosterone, periods usually stop within a few months, but breakthrough bleeding is not rare; one review reports it in up to about one third of people, especially early in treatment. Light, occasional bleeding that settles can be noted and discussed at follow-up (PMID 38300501, PMID 38876414).',
                },
                {
                    type: 'ul',
                    items: [
                        'Bleeding that lasts more than a few months, gets heavier, comes with marked pain, happens after sex, or starts again after a year without periods needs to be assessed.',
                        'When you bleed, first rule out pregnancy: testosterone is not contraception, and no periods does not mean you cannot get pregnant. A pregnancy test may be needed (PMID 31188325, PMID 28945902).',
                        'Your doctor may look for causes such as endometrial problems, cervical changes, vaginal atrophy or infection. Do not raise or stop your dose on your own to try to stop the bleeding.',
                        'In trans women, unusual bleeding such as blood in the urine or stool, vaginal-like bleeding or unexplained bruising needs its source checked; do not assume it is a normal effect of hormones.',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Heavy bleeding, such as soaking a pad in an hour or passing large clots, with dizziness, a racing heart, pale skin or fainting, is an emergency; get emergency care or call emergency services. Testosterone is not contraception. Persistent, painful or new bleeding after a year without periods needs a doctor to assess it, and you should not adjust your dose yourself.',
                },
            ],
        },
        {
            id: 'labs',
            title: 'Lab tests and monitoring',
            level: 'advanced',
            blocks: [
                {
                    type: 'p',
                    text: 'Lab tests are part of follow-up, not a score. A common schedule is a baseline before starting, a check 3 to 6 months after starting or changing treatment, then once a year when stable; the exact tests and timing depend on your treatment, age and risks (PMID 28945902, PMID 34081614).',
                },
                {
                    type: 'ul',
                    items: [
                        'Estradiol and testosterone: these show whether your levels are in the target range, and the target differs by treatment direction and guideline. Testosterone treatment usually follows total testosterone, while feminizing treatment may follow both estradiol and testosterone.',
                        'CBC: a complete blood count shows hemoglobin and hematocrit, which testosterone may raise; a lasting rise needs assessment (PMID 39913688).',
                        'Liver tests, lipids and HbA1c: estrogen, anti-androgens and testosterone can all affect these markers, so people with metabolic or liver risks need their checks on schedule.',
                        'Prolactin: your doctor may monitor it while you take medicines such as cyproterone acetate (CPA) (PMID 29708436). Bone density: people with risk factors may need a DEXA scan (PMID 35509260).',
                    ],
                },
                {
                    type: 'p',
                    text: 'Trough and peak: oral and injected forms rise and fall more, so the timing of the blood draw changes the result, while transdermal gel or patches tend to be steadier. Have your blood drawn when your prescriber asks, not at a time you pick yourself.',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'Do not chase a number by raising, lowering or stopping your dose on your own. Lab results need to be read with your symptoms, the timing of your dose and the reference range; bring them to your prescriber, who will explain them and decide the next step. If you have emergency signs such as chest pain, shortness of breath, jaundice or swelling in one leg, do not wait for lab results; get medical help right away.',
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
                    text: "Many medicines change how hormones are metabolized. CYP3A4 inducers such as carbamazepine, phenytoin, rifampicin and St John's wort can speed the clearance of estrogen or progestogen, while inhibitors such as ketoconazole, itraconazole, some HIV medicines and grapefruit can raise hormone levels. Most evidence comes from pharmacokinetic studies, and the real effect varies from person to person (PMID 28945902).",
                },
                {
                    type: 'ul',
                    items: [
                        "Tell your prescriber and pharmacist about every prescription medicine, over-the-counter drug, herbal product and supplement, including anti-seizure medicines, antifungals, HIV medicines, anticoagulants and St John's wort.",
                        'Grapefruit and grapefruit juice can affect how some medicines are metabolized; check your label or ask a pharmacist whether you need to avoid them.',
                        'Smoking and alcohol: smoking raises the risk of blood clots, and alcohol adds load to the liver; both can amplify the risks of hormone therapy.',
                        'Before surgery, a hospital stay or a dental procedure, tell the surgeon, anesthesiologist and nurses about all the hormones, anti-androgens, progestogens and anticoagulants you take. Whether to pause estrogen or testosterone is for the surgical and anesthesia team to decide; do not stop on your own (PMID 33819637, PMID 34081614).',
                    ],
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Do not stop or add a medicine that may interact with your hormones on your own, and do not stop your hormones just because you are having surgery. Clot risk is higher around surgery, and the medical team will arrange prevention. If you have chest pain, shortness of breath, swelling in one leg or unusual bleeding, get medical help right away.',
                },
            ],
        },
        {
            id: 'pharmacokinetics',
            title: 'Pharmacokinetics: why timing matters',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'Pharmacokinetics describes what happens to a medicine once it is in your body: absorption, distribution, metabolism and elimination. An oral tablet passes through the gut and then the portal vein to the liver, where part of it is broken down before it reaches the rest of the body; this is the first-pass effect. Transdermal gel and patches bypass most of that first pass, while an injection goes into muscle or fat and is absorbed from there. That is why routes differ in the shape of their peaks and troughs (PMID 27916515, PMID 34081614).',
                },
                {
                    type: 'ul',
                    items: [
                        'Oral: absorbed fairly quickly, peaks a few hours after the dose and then falls, with clear ups and downs over the day.',
                        'Sublingual or buccal: absorbed through the lining of the mouth, peaks sooner and usually lasts a shorter time; whatever you swallow still goes through the liver first.',
                        'Gel: applied once a day; absorption depends on the site, how much you apply and whether it gets washed off. Levels are usually steadier than oral, but they vary a lot between people.',
                        'Patches: designed to release over several days, so levels stay fairly steady; heat can make release faster.',
                        'Injections: long-acting esters in particular form a depot, peak higher and then decline slowly over days to weeks, with the widest peaks and troughs (PMID 30307546).',
                    ],
                },
                {
                    type: 'p',
                    text: 'Half-life and steady state: the half-life is the time it takes for the blood level to fall by half. When you take a medicine at a fixed interval, levels build up and reach steady state after about 4 to 5 half-lives; after that, the peak after each dose and the trough before the next one repeat in roughly the same pattern. At treatment doses, most hormones are cleared by first-order kinetics, meaning a fixed proportion is cleared per unit of time rather than a fixed amount (PMID 30307546).',
                },
                {
                    type: 'math',
                    text: 'C(t) = C_0\\,e^{-kt} \\qquad t_{1/2} = \\frac{\\ln 2}{k}',
                    caption:
                        'First-order elimination in plain form: the level falls by a proportion, and the half-life is the time to fall by half. This is not a dose calculator.',
                },
                {
                    type: 'p',
                    text: 'Timing of blood tests: a lab result only means something if the time of the draw is known. A trough is usually drawn before the next dose, while peak timing depends on the form and route; oral, gel, patch and injection forms all peak at different times. Have blood drawn when your prescriber asks, do not compare results drawn at different times, and do not use one result to guess your level for the whole day (PMID 28945902, PMID 34081614).',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'This section explains concepts; it is not a dose calculator. Half-life, peaks, troughs and steady state cannot tell you how to start, raise or catch up a dose on your own. Liver and kidney function, body weight, skin absorption and drug interactions all change the real level. Follow your label after a missed dose instead of trying to top up, and let your prescriber make every dose decision.',
                },
            ],
        },
        {
            id: 'evidence',
            title: 'Evidence and disagreements',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'When you read medical evidence, start with the study design. A randomized controlled trial can separate the treatment from the comparison, so it gives the strongest causal evidence; cohort and case-control studies follow people in the real world and can suggest a link but are easily distorted by confounding; cross-sectional studies, case reports and expert opinion only offer clues. Randomized trials in transgender HRT are scarce, and most advice comes from observational studies, clinical guidelines and careful extrapolation from cisgender research (PMID 33644622, PMID 28945902).',
                },
                {
                    type: 'ul',
                    items: [
                        'Progesterone and breast growth: only the protocol of one randomized trial has been published, and that paper reports the design rather than results; observational data are small and measure outcomes differently, so the idea that progesterone grows breasts remains unproven (PMID 38124194, PMID 36007714). Breast growth itself is often limited and varies between people; in the cited study the median cup size was below an A (PMID 39150977); the BREST classification was developed because Tanner staging does not describe the breast response of trans women well (PMID 33559998).',
                        'Breast cancer risk: a Dutch national cohort found that trans women on hormones still had a lower breast cancer risk than cisgender women, but the risk rose with more years of estrogen use; the evidence on screening method and frequency is still thin (PMID 31088823, PMID 36792271, PMID 38262089).',
                        'Mood: a systematic review found hormone therapy was on average associated with better quality of life and less depression and anxiety, but certainty was low, bias risk high and samples small, so this does not show that hormones treat depression (PMID 33644622).',
                        'VTE and route: the difference between oral and transdermal estrogen comes mainly from observational studies; transdermal may be lower risk, but it is not zero, and no large randomized trial proves that transdermal is safe (PMID 33819637, PMID 37816389).',
                        'Meningioma: the link between high-dose, long-term cyproterone acetate and meningioma comes from cohort and case-control studies, which is observational evidence, and it should not be extended to every progestogen (PMID 33536184, PMID 34187864, PMID 38537944).',
                    ],
                },
                {
                    type: 'p',
                    text: 'Correlation is not causation. People who take a medicine often differ from those who do not in age, weight, smoking, other conditions and how closely they are monitored, and observational studies cannot fully adjust for all of that. A case report can flag a possible risk, but it cannot tell you how often it happens or prove that the medicine caused it. When you see that a medicine is linked to an outcome, ask: compared with whom, followed for how long, how was the outcome defined, and was there a dose relationship?',
                },
                {
                    type: 'p',
                    text: 'How to read an abstract: check the study type, sample size, comparison group and follow-up, then the main outcome and confidence interval, and finally the limitations the authors admit. Conclusions in an abstract are often stronger than the full text supports; if the abstract says something may be linked, do not read it as proven. Read the full paper and peer review when you can, label preprints as not peer reviewed, and remember that one study rarely changes treatment, while guidelines and systematic reviews combine many studies (PMID 33644622).',
                },
                {
                    type: 'warn',
                    kind: 'important',
                    text: 'When evidence is limited, caution beats adventure. Do not start, raise, switch or stop treatment because of one paper, one post or one case report; and do not assume every claim is equally trustworthy just because randomized trials are scarce. Take the research to your prescriber and let them weigh it against guidelines, your situation and your monitoring results.',
                },
            ],
        },
        {
            id: 'emergency',
            title: 'Emergencies: one page',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'This page is only about action. If any item below applies to you, call your local emergency number now, or have someone take you to an emergency department immediately. Do not wait for your next appointment, do not search online first, and do not drive yourself. If you might harm yourself or someone else, treat that as an emergency too (PMID 28945902).',
                },
                {
                    type: 'ul',
                    items: [
                        'Clot or pulmonary embolism: sudden swelling, pain, redness or warmth in one leg; sudden shortness of breath, chest pain, coughing up blood or fainting. Do not massage or apply heat to the leg (PMID 37816389, PMID 33819637).',
                        'Stroke: a drooping face, weakness in one arm or leg, slurred speech, sudden loss of vision or part of the visual field, or a sudden severe headache. Note the time symptoms began; it matters for treatment.',
                        'Severe allergy: hives, swelling of the lips, tongue or throat, trouble breathing, dizziness or fainting. This may need adrenaline; call emergency services immediately.',
                        'Liver failure: yellowing of the skin or eyes, very dark urine, pale stools, lasting pain in the upper right of the belly, confusion or unusual drowsiness.',
                        'Mania or psychosis: sleeping very little but feeling full of energy, racing thoughts, grandiosity, impulsive or dangerous behavior, hallucinations or delusions.',
                        'Thoughts of suicide: wanting to die, wanting to hurt yourself, or having already hurt yourself. Do not stay alone; call emergency services or a crisis line, or have someone you trust go with you to the emergency department.',
                        'Severe infection: high fever with chills, redness around an injection site that spreads quickly, pus, throbbing pain, or a change in alertness.',
                        'Chest pain or severe abdominal pain: lasting chest pain with sweating or pain spreading to the arm or jaw; severe or lasting belly pain, a rigid belly, repeated vomiting or blood in the stool.',
                    ],
                },
                {
                    type: 'p',
                    text: 'At the emergency department, bring your medicine list or your boxes: hormones, anti-androgens, progesterone, anticoagulants, and every prescription drug, over-the-counter medicine, herb and supplement. Write down your recent doses and times, allergies, past clots, liver disease, mental health history, and when your last period was or whether pregnancy is possible. Tell the clinician you are on GAHT; do not leave it out because it feels awkward.',
                },
                {
                    type: 'p',
                    text: 'Do not stop your medicines on your own unless emergency staff or a doctor tells you to. Treating the emergency comes before any hormone plan. If you are told to pause something, write down which medicine, why and for how long, and contact your prescriber as soon as you are stable. Stopping suddenly can cause rebound symptoms, but that should never stop you from getting emergency care first.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'Again: VTE, stroke, severe allergy, liver failure, mania or psychosis, thoughts of suicide, severe infection, chest pain and severe abdominal pain are emergencies. Call emergency services or go to an emergency department, do not drive yourself, and bring your medicine list. Do not stop your medicines on your own unless emergency staff or a doctor tells you to.',
                },
            ],
        },
        {
            id: 'references',
            title: 'References',
            level: 'extended',
            blocks: [
                {
                    type: 'p',
                    text: 'The sources cited in the body of this guide are listed by topic below. Each entry gives the first author, journal, year, title and PMID. Product labels are not PubMed records, so they are listed separately at the end without a PMID. Titles keep the meaning of the PubMed record; only capitalization and punctuation have been normalized.',
                },
                {
                    type: 'ul',
                    items: [
                        'Guidelines and reviews: Hembree et al., J Clin Endocrinol Metab, 2017. Endocrine Treatment of Gender-Dysphoric/Gender-Incongruent Persons: An Endocrine Society Clinical Practice Guideline. PMID 28945902',
                        'Guidelines and reviews: Glintborg et al., Eur J Endocrinol, 2021. Management of endocrine disease: optimal feminizing hormone treatment in transgender people. PMID 34081614',
                        'Guidelines and reviews: Tangpricha et al., Lancet Diabetes Endocrinol, 2017. Oestrogen and anti-androgen therapy for transgender women. PMID 27916515',
                        "Guidelines and reviews: T'Sjoen et al., Endocr Rev, 2019. Endocrinology of Transgender Medicine. PMID 30307546",
                        'Guidelines and reviews: Patel et al., Endocr Pract, 2022. Progestogen Use in Gender-Affirming Hormone Therapy: A Systematic Review. PMID 36007714',
                        'Breasts and cancer: Alcon et al., Ann Plast Surg, 2021. The Breast Response to Estrogenic Stimulation in Transwomen Classification: Evaluation of Breast Response to Estrogenic Stimulation in Transwomen. PMID 33559998',
                        'Breasts and cancer: Boogers et al., J Clin Endocrinol Metab, 2025. Variations in Volume: Breast Size in Trans Women in Relation to Timing of Testosterone Suppression. PMID 39150977',
                        'Breasts and cancer: de Blok et al., BMJ, 2019. Breast cancer risk in transgender people receiving hormone treatment: nationwide cohort study in the Netherlands. PMID 31088823',
                        'Breasts and cancer: Hayward et al., Semin Ultrasound CT MR, 2023. Updates in Transgender Breast Imaging. PMID 36792271',
                        'Breasts and cancer: Cathcart-Rake et al., Maturitas, 2024. Breast cancer and gender-affirming hormone therapy for transgender and gender-diverse (TGD) individuals. PMID 38262089',
                        'Breasts and cancer: Dijkman et al., BMC Pharmacol Toxicol, 2023. Addition of progesterone to feminizing gender-affirming hormone therapy in transgender individuals for breast development: a randomized controlled trial. PMID 38124194',
                        'Breasts and cancer: Kanakis et al., Andrology, 2019. EAA clinical practice guidelines-gynecomastia evaluation and management. PMID 31099174',
                        'Clot and cardiovascular: Zucker et al., Endocr Pract, 2021. Minimizing Venous Thromboembolism in Feminizing Hormone Therapy: Applying Lessons From Cisgender Women and Previous Data. PMID 33819637',
                        'Clot and cardiovascular: Dix et al., Thromb Haemost, 2024. Venous Thromboembolism and Estrogen-Containing Gender-Affirming Hormone Therapy. PMID 37816389',
                        'Clot and cardiovascular: Arrington-Sanders et al., Endocr Pract, 2023. Assessing and Addressing the Risk of Venous Thromboembolism Across the Spectrum of Gender Affirming Care: A Review. PMID 36539066',
                        'Clot and cardiovascular: Mullins et al., J Thromb Haemost, 2024. Thrombotic risk associated with gender-affirming hormone therapy. PMID 38795871',
                        'Clot and cardiovascular: Chan Swe et al., Metabol Open, 2022. The effects of gender-affirming hormone therapy on cardiovascular and skeletal health: A literature review. PMID 35282421',
                        'Clot and cardiovascular: Ford et al., J Hum Nutr Diet, 2022. Characterising body composition and bone health in transgender individuals receiving gender-affirming hormone therapy. PMID 35509260',
                        'Clot and cardiovascular: Velho et al., Andrology, 2017. Effects of testosterone therapy on BMI, blood pressure, and laboratory profile of transgender men: a systematic review. PMID 28709177',
                        'Clot and cardiovascular: Liu et al., Blood Adv, 2025. Diagnosis, management, and outcomes of drug-induced erythrocytosis: a systematic review. PMID 39913688',
                        'Anti-androgens and meningioma: Weill et al., BMJ, 2021. Use of high dose cyproterone acetate and risk of intracranial meningioma in women: cohort study. PMID 33536184',
                        'Anti-androgens and meningioma: Mikkelsen et al., J Neurol Neurosurg Psychiatry, 2022. Cyproterone acetate and risk of meningioma: a nationwide cohort study. PMID 34187864',
                        'Anti-androgens and meningioma: Roland et al., BMJ, 2024. Use of progestogens and the risk of intracranial meningioma: national case-control study. PMID 38537944',
                        'Anti-androgens and meningioma: Bisson et al., Endocr Pract, 2018. Prolactin levels do not rise among transgender women treated with estradiol and spironolactone. PMID 29708436',
                        'Mood and mental health: Baker et al., J Endocr Soc, 2021. Hormone Therapy, Mental Health, and Quality of Life Among Transgender People: A Systematic Review. PMID 33644622',
                        'Mood and mental health: Young et al., Am J Geriatr Psychiatry, 1997. Hormone replacement therapy and late-life mania. PMID 9106383',
                        'Mood and mental health: Hanyu et al., Front Psychiatry, 2025. Case Report: Menstrual cycle-related psychosis in bipolar I disorder, remitting with a combined oral contraceptive. PMID 41425818',
                        'Mood and mental health: Draper et al., Case Rep Psychiatry, 2024. Electroconvulsive Therapy in Transgender and Gender Diverse Population: A Case Report and Review of Literature. PMID 38746078',
                        'Bleeding and fertility: Lai et al., J Adolesc Health, 2020. Fertility Counseling for Transgender Adolescents: A Review. PMID 32115323',
                        'Bleeding and fertility: Chen et al., J Adolesc Health, 2017. Fertility Preservation for Transgender Adolescents. PMID 28363716',
                        'Bleeding and fertility: da Silva et al., J Endocrinol Invest, 2024. Persistent vaginal bleeding during gender-affirming hormone therapy in transgender men. PMID 38300501',
                        'Bleeding and fertility: Grimstad et al., Am J Obstet Gynecol, 2024. Management of breakthrough bleeding in transgender and gender diverse individuals on testosterone. PMID 38876414',
                        'Bleeding and fertility: Schwartz et al., Obstet Gynecol, 2019. Approaches to Vaginal Bleeding and Contraceptive Counseling in Transgender and Gender Nonbinary Patients. PMID 31188325',
                        'Product labels: estradiol gel 0.06% label (China): 1 g contains 0.6 mg estradiol, half a ruler is about 1.25 g (0.75 mg) and a full ruler is 2.5 g (1.5 mg). Not a PubMed record; no PMID.',
                        'Product labels: EstroGel 0.06% pump label: 1 pump = 1.25 g = 0.75 mg estradiol. Not a PubMed record; no PMID.',
                    ],
                },
                {
                    type: 'p',
                    text: 'A note on abstracts: an abstract is not the full paper. The topic groups here only help you find a source; the actual conclusions, the people studied and the limitations belong to the full text. Guidelines and systematic reviews are usually a better starting point for a treatment question than a single observational study. For product labels, the strength, ruler and pump numbers that count are the ones on the package in your hands.',
                },
                {
                    type: 'warn',
                    kind: 'caution',
                    text: 'A single reference is not a reason to change treatment. Do not start, stop or change treatment because of one paper; dose decisions belong to your prescriber. If you need to judge whether the evidence applies to you, bring the full text and your own situation to your prescriber.',
                },
            ],
        },
    ],
};

export default EN;
