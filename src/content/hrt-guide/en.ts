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
    intro:
        'This guide is here to save you some wrong turns when you start or continue HRT: first, what the medicine in your hand actually is and how to use it; then, how your body may respond; and last, which situations cannot wait. It does not make medical decisions for you, but it can help you ask clearer questions.',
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
                    caption: 'Label math: strength, ruler and milligrams. This is not a prescription; your product may differ.',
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
                    text: 'If the injection site becomes red, swollen, hot, painful, hard or turns into an abscess, get medical help. If you get hives, trouble breathing or facial swelling, these can be life-threatening, so call emergency services or get medical help right away. For a missed injection, follow your label catch-up advice and never double up (PMID 39913688).',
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
                        'Bicalutamide: the main concern is the liver, so liver function needs monitoring (PMID 38537944).',
                        'GnRH medicines can briefly raise hormone levels at first (a flare) before they fall; they are injections, so watch the injection site, and long-term use may affect bone density (PMID 29708436).',
                    ],
                },
                {
                    type: 'p',
                    text: 'The link between CPA and meningioma is reported in case reports and observational studies, so the evidence is limited, and it relates to dose and how long you take it; get medical help for symptoms like headaches or vision changes. Do not stack several anti-androgens on your own or treat them as something you can freely raise (PMID 33819637).',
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
                    text: 'The evidence that progesterone reliably grows breasts is thin. A protocol for a randomized controlled trial has been published, but the study is still underway, so this is not a proven finding (PMID 38124194, PMID 36007714).',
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
                    text: 'Testosterone can raise your hematocrit, so your blood count is checked regularly; talk to your prescriber about acne or sleep apnea. Get medical help right away for chest pain, shortness of breath or swelling in one leg (PMID 39913688, PMID 38300501).',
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
    ],
};

export default EN;
