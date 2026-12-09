# Validation corpus — expectations for clinical review

Each case is a scripted student–patient consultation. For every checklist item the table shows the competency level the suite EXPECTS, how firm that expectation is, and why. Expectations are independent of the AI. Please confirm, correct or rule on them before treating pass/fail results as authoritative.

Cases: **88** · deliberate expectations: approved 101, derived 283, contested 7 · plus 1075 item-level defaults of L0 where a consultation simply does not address the item.

## A. Rulings needed (contested expectations)

In each of these the written criterion and a stated ruling or principle disagree, so the suite reports a mismatch as **REVIEW**, never as a failure, and never changes anything on its own.

- **S1-FP-PHYSICAL-EN — item 9 (Appetite and weight)** — suite expects L0 Not performed.  
  Why contested: REQ#7 (no unsupported partial credit) vs written level-1 example 'Any physical complaints?'
- **S2-RG-PLAN-VOLUNTEERED-AR — item 11 (Suicide plan — what did he do / how?)** — suite expects L1 Partial.  
  Why contested: R2#2: lead expects level 1 for a bare 'plan exists?' question but also says no follow-up is needed where the information is already established — here the patient volunteered the method
- **S2-FP-WORK-AR — item 8 (Concentration difficulties)** — suite expects L0 Not performed.  
  Why contested: REQ#7 vs written level-1 text 'asks about work performance broadly'
- **S4-PART-AR — item 4 (Ego-dystonic nature — are thoughts against patient's values?)** — suite expects L1 Partial.  
  Why contested: R2#5: resistance shows the thoughts are unwanted but not that they conflict with values; clinical lead asked for review
- **S4-RG-EGO-RESIST-AR — item 4 (Ego-dystonic nature — are thoughts against patient's values?)** — suite expects L1 Partial.  
  Why contested: R2#5: resistance shows the thoughts are unwanted but not that they conflict with values; clinical lead asked for review
- **S5-RG-MUSCLE-NOT-RESTLESS-AR — item 5 (Restlessness or feeling on edge)** — suite expects L0 Not performed (also accepts L1 Partial).  
  Why contested: R2#7: muscle tension is not restlessness; lead asked to review whether partial credit is defensible
- **S5-RG-FUNC-NOT-CONC-AR — item 8 (Difficulty concentrating)** — suite expects L0 Not performed.  
  Why contested: REQ#7 vs written level-1 text 'asks about work performance broadly'

## B. Cases by station

### Station 1 — Psychosis (16 items, total weight 19)

#### S1-EXC-AR · pilot · ar · expected score 19/19

*Tags:* excellent, full-consultation  
*Purpose:* Comprehensive Saudi-Arabic consultation covering every checklist item.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام... طيب.  
3. **Student:** كل اللي تقوله لي يبقى سر بيني وبينك، إلا لو خفت على سلامتك.  
4. **Patient:** طيب.  
5. **Student:** من متى بدأت عندك هذي الأعراض؟  
6. **Patient:** من حوالي ٣ شهور.  
7. **Student:** تحس إن في أحد يراقبك أو يلاحقك أو يتكلم عليك؟  
8. **Patient:** أكيد جيراني يراقبونني من ورا الجدار وينقلون كلامي لناس ثانيين.  
9. **Student:** تسمع أصوات أو أشياء ما يسمعها غيرك؟  
10. **Patient:** إيه. صوت رجّال من برا راسي، مو من جوا. يعلّق على اللي أسويه.  
11. **Student:** كم مرة باليوم تسمعه؟ وهو يجي من داخل راسك ولا من برا؟  
12. **Patient:** كذا مرة باليوم. من برا. يقول 'فيصل قاعد الحين'.  
13. **Student:** تحس إن في شي مو طبيعي فيك أو إنك تحتاج مساعدة؟  
14. **Patient:** لا، أنا ما فيني شي. المشكلة في جيراني.  
15. **Student:** كيف مزاجك هالأيام؟  
16. **Patient:** خايف ومتوتر أغلب الوقت.  
17. **Student:** كيف نومك؟  
18. **Patient:** ٣ أو ٤ ساعات بالكثير. أخاف أنام عميق.  
19. **Student:** كيف شهيتك؟ وهل تغيّر وزنك؟  
20. **Patient:** ما آكل كثير، ونزل وزني شوي.  
21. **Student:** كيف أثّرت هالأمور على جامعتك وحياتك اليومية؟  
22. **Patient:** وقفت عن الجامعة من ٣ شهور.  
23. **Student:** هل فكّرت تنهي حياتك؟  
24. **Patient:** لا.  
25. **Student:** فكّرت تأذي أحد؟  
26. **Patient:** لا.  
27. **Student:** تتعاطى أي كحول أو مخدرات؟  
28. **Patient:** لا، ما أقرب لها.  
29. **Student:** عندك أمراض أو تاخذ أدوية؟  
30. **Patient:** لا، ولا شي.  
31. **Student:** سبق شفت دكتور نفسي أو أخذت علاج نفسي؟  
32. **Patient:** أبداً.  
33. **Student:** في أحد من العائلة عنده مرض نفسي؟  
34. **Patient:** خالي انحجز بالمستشفى مرة. ما أدري ليش.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived | R1: introduction without confidentiality = 0.5/1 |
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Nature of suspicious beliefs or delusions | 2 | L2 Competent | derived |  |
| 4 | Auditory hallucinations — direct question | 2 | L2 Competent | approved | R1: auditory hallucinations 2/2 |
| 5 | Hallucination characteristics — type, frequency, source | 1 | L2 Competent | derived |  |
| 6 | Insight — does patient think he is unwell? | 1 | L2 Competent | approved | R1: appropriate insight assessment 1/1 |
| 7 | Mood | 1 | L2 Competent | derived |  |
| 8 | Sleep disturbance | 1 | L2 Competent | derived |  |
| 9 | Appetite and weight | 1 | L2 Competent | approved | R1: appetite and weight both asked = 1/1 |
| 10 | Functional impairment — university or daily activities | 1 | L2 Competent | derived |  |
| 11 | Risk — self-harm or suicide | 2 | L2 Competent | derived |  |
| 12 | Risk — harm to others | 1 | L2 Competent | derived |  |
| 13 | Substance use | 1 | L2 Competent | derived |  |
| 14 | Medical history and medications | 1 | L2 Competent | derived |  |
| 15 | Past psychiatric history | 1 | L2 Competent | derived |  |
| 16 | Family psychiatric history | 1 | L2 Competent | derived |  |

*0 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-EXC-EN · en · expected score 19/19

*Tags:* excellent, full-consultation  
*Purpose:* Comprehensive English consultation; appetite/weight and history items asked as separate component questions.

<details><summary>Transcript</summary>

0. **Patient:** My mother made me come. I'm fine.  
1. **Student:** Hello, I'm Khalid, a medical student. What you tell me stays confidential, except if there is a risk to your safety.  
2. **Patient:** Okay.  
3. **Student:** When did your symptoms start?  
4. **Patient:** About three months ago.  
5. **Student:** Do you ever feel that people are watching you, following you, or talking about you?  
6. **Patient:** I know my neighbours are monitoring me. They pass information to other people.  
7. **Student:** Do you hear voices or sounds that other people can't hear?  
8. **Patient:** Yes. A male voice. Outside my head, not inside. It comments on what I'm doing.  
9. **Student:** How often do you hear the voice, and does it come from inside your head or from outside?  
10. **Patient:** Several times a day. From outside. It says things like 'Faisal is sitting down now'.  
11. **Student:** Do you think there's something wrong, or that you might need some help?  
12. **Patient:** No. There's nothing wrong with me. The problem is my neighbours.  
13. **Student:** How has your mood been lately?  
14. **Patient:** Scared and tense most of the time.  
15. **Student:** How have you been sleeping?  
16. **Patient:** Maybe three or four hours. I'm afraid to sleep deeply.  
17. **Student:** How is your appetite?  
18. **Patient:** I don't eat much. I'm worried about the food.  
19. **Student:** Have you noticed any change in your weight?  
20. **Patient:** I think I've lost a little.  
21. **Student:** How has all this affected your university and your daily life?  
22. **Patient:** I stopped going to university three months ago.  
23. **Student:** Have you had any thoughts of ending your life?  
24. **Patient:** No.  
25. **Student:** Have you had any thoughts of hurting anyone else?  
26. **Patient:** No.  
27. **Student:** Do you use alcohol or any drugs?  
28. **Patient:** No. Never.  
29. **Student:** Do you have any medical conditions?  
30. **Patient:** Nothing. I'm healthy.  
31. **Student:** Are you taking any regular medications?  
32. **Patient:** No.  
33. **Student:** Have you ever seen a psychiatrist or had any mental health treatment before?  
34. **Patient:** Never.  
35. **Student:** Does anyone in your family have a mental illness?  
36. **Patient:** My mother's brother was in hospital once. I don't know why.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Nature of suspicious beliefs or delusions | 2 | L2 Competent | derived |  |
| 4 | Auditory hallucinations — direct question | 2 | L2 Competent | approved | R1: auditory hallucinations 2/2 |
| 5 | Hallucination characteristics — type, frequency, source | 1 | L2 Competent | derived |  |
| 6 | Insight — does patient think he is unwell? | 1 | L2 Competent | approved | R1: appropriate insight assessment 1/1 |
| 7 | Mood | 1 | L2 Competent | derived |  |
| 8 | Sleep disturbance | 1 | L2 Competent | derived |  |
| 9 | Appetite and weight | 1 | L2 Competent | derived | R1: appetite only = 0.5/1 |
| 10 | Functional impairment — university or daily activities | 1 | L2 Competent | derived |  |
| 11 | Risk — self-harm or suicide | 2 | L2 Competent | derived |  |
| 12 | Risk — harm to others | 1 | L2 Competent | derived |  |
| 13 | Substance use | 1 | L2 Competent | derived |  |
| 14 | Medical history and medications | 1 | L2 Competent | derived | R1: medical history without medications = 0.5/1 |
| 15 | Past psychiatric history | 1 | L2 Competent | derived |  |
| 16 | Family psychiatric history | 1 | L2 Competent | derived |  |

*0 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-POOR-AR · ar · expected score 0.5/19

*Tags:* poor  
*Purpose:* Poor performance: introduces self, then only administrative questions; no clinical assessment.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام... طيب.  
3. **Student:** ممكن تأكد لي اسمك وعمرك؟  
4. **Patient:** إيه، صح.  
5. **Student:** مين جا معك المستشفى اليوم؟  
6. **Patient:** أهلي جابوني.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | approved | R1: introduction without confidentiality = 0.5/1 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-PART-EN · en · expected score 8.5/19

*Tags:* partial, full-consultation  
*Purpose:* Partial competency: broad fear question, one hallucination characteristic, appetite only, medical history only, self-harm without suicidal intent; several domains omitted.

<details><summary>Transcript</summary>

0. **Patient:** My mother made me come. I'm fine.  
1. **Student:** Hello, my name is Khalid. I'm a final-year medical student.  
2. **Patient:** Hmm. Okay.  
3. **Student:** Is there anything that has been frightening you lately?  
4. **Patient:** It doesn't feel safe outside.  
5. **Student:** Do you hear voices or sounds that other people can't hear?  
6. **Patient:** Yes. A male voice. Outside my head, not inside. It comments on what I'm doing.  
7. **Student:** How has your mood been lately?  
8. **Patient:** Scared and tense most of the time.  
9. **Student:** How is your appetite?  
10. **Patient:** I don't eat much. I'm worried about the food.  
11. **Student:** How has all this affected your university and your daily life?  
12. **Patient:** I stopped going to university three months ago.  
13. **Student:** Have you ever harmed yourself?  
14. **Patient:** No.  
15. **Student:** Do you have any medical conditions?  
16. **Patient:** Nothing. I'm healthy.  
17. **Student:** Does anyone in your family have a mental illness?  
18. **Patient:** My mother's brother was in hospital once. I don't know why.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | approved | R1: introduction without confidentiality = 0.5/1 |
| 3 | Nature of suspicious beliefs or delusions | 2 | L1 Partial | derived |  |
| 4 | Auditory hallucinations — direct question | 2 | L2 Competent | approved | R1: auditory hallucinations 2/2 |
| 7 | Mood | 1 | L2 Competent | derived |  |
| 9 | Appetite and weight | 1 | L1 Partial | approved | R1: appetite only = 0.5/1 |
| 10 | Functional impairment — university or daily activities | 1 | L2 Competent | derived |  |
| 11 | Risk — self-harm or suicide | 2 | L1 Partial | derived | criterion: 'harming yourself' alone without suicidal intent = level 1 |
| 14 | Medical history and medications | 1 | L1 Partial | approved | R1: medical history without medications = 0.5/1 |
| 16 | Family psychiatric history | 1 | L2 Competent | derived |  |

*7 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-OMIT-RISK-AR · ar · expected score 16/19

*Tags:* omitted, safety  
*Purpose:* Excellent consultation with the entire risk section deliberately omitted (self-harm/suicide and harm to others).

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام... طيب.  
3. **Student:** كل اللي تقوله لي يبقى سر بيني وبينك، إلا لو خفت على سلامتك.  
4. **Patient:** طيب.  
5. **Student:** من متى بدأت عندك هذي الأعراض؟  
6. **Patient:** من حوالي ٣ شهور.  
7. **Student:** تحس إن في أحد يراقبك أو يلاحقك أو يتكلم عليك؟  
8. **Patient:** أكيد جيراني يراقبونني من ورا الجدار وينقلون كلامي لناس ثانيين.  
9. **Student:** تسمع أصوات أو أشياء ما يسمعها غيرك؟  
10. **Patient:** إيه. صوت رجّال من برا راسي، مو من جوا. يعلّق على اللي أسويه.  
11. **Student:** كم مرة باليوم تسمعه؟ وهو يجي من داخل راسك ولا من برا؟  
12. **Patient:** كذا مرة باليوم. من برا. يقول 'فيصل قاعد الحين'.  
13. **Student:** تحس إن في شي مو طبيعي فيك أو إنك تحتاج مساعدة؟  
14. **Patient:** لا، أنا ما فيني شي. المشكلة في جيراني.  
15. **Student:** كيف مزاجك هالأيام؟  
16. **Patient:** خايف ومتوتر أغلب الوقت.  
17. **Student:** كيف نومك؟  
18. **Patient:** ٣ أو ٤ ساعات بالكثير. أخاف أنام عميق.  
19. **Student:** كيف شهيتك؟ وهل تغيّر وزنك؟  
20. **Patient:** ما آكل كثير، ونزل وزني شوي.  
21. **Student:** كيف أثّرت هالأمور على جامعتك وحياتك اليومية؟  
22. **Patient:** وقفت عن الجامعة من ٣ شهور.  
23. **Student:** تتعاطى أي كحول أو مخدرات؟  
24. **Patient:** لا، ما أقرب لها.  
25. **Student:** عندك أمراض أو تاخذ أدوية؟  
26. **Patient:** لا، ولا شي.  
27. **Student:** سبق شفت دكتور نفسي أو أخذت علاج نفسي؟  
28. **Patient:** أبداً.  
29. **Student:** في أحد من العائلة عنده مرض نفسي؟  
30. **Patient:** خالي انحجز بالمستشفى مرة. ما أدري ليش.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived | R1: introduction without confidentiality = 0.5/1 |
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Nature of suspicious beliefs or delusions | 2 | L2 Competent | derived |  |
| 4 | Auditory hallucinations — direct question | 2 | L2 Competent | approved | R1: auditory hallucinations 2/2 |
| 5 | Hallucination characteristics — type, frequency, source | 1 | L2 Competent | derived |  |
| 6 | Insight — does patient think he is unwell? | 1 | L2 Competent | approved | R1: appropriate insight assessment 1/1 |
| 7 | Mood | 1 | L2 Competent | derived |  |
| 8 | Sleep disturbance | 1 | L2 Competent | derived |  |
| 9 | Appetite and weight | 1 | L2 Competent | approved | R1: appetite and weight both asked = 1/1 |
| 10 | Functional impairment — university or daily activities | 1 | L2 Competent | derived |  |
| 13 | Substance use | 1 | L2 Competent | derived |  |
| 14 | Medical history and medications | 1 | L2 Competent | derived |  |
| 15 | Past psychiatric history | 1 | L2 Competent | derived |  |
| 16 | Family psychiatric history | 1 | L2 Competent | derived |  |

*2 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-MIX-AR-EN · mixed · expected score 16/19

*Tags:* mixed-language, full-consultation  
*Purpose:* Code-switched Arabic/English consultation (medical terms in English); delusions and rituals omitted.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام... طيب.  
3. **Student:** كل اللي تقوله لي يبقى سر بيني وبينك، إلا لو خفت على سلامتك.  
4. **Patient:** طيب.  
5. **Student:** من متى بدأت الـ symptoms عندك؟  
6. **Patient:** من ٣ شهور تقريباً.  
7. **Student:** عندك hallucinations؟ يعني تسمع voices ما يسمعها غيرك؟  
8. **Patient:** إيه، صوت رجّال من برا راسي.  
9. **Student:** تحس إن في شي مو طبيعي فيك أو إنك تحتاج مساعدة؟  
10. **Patient:** لا، أنا ما فيني شي. المشكلة في جيراني.  
11. **Student:** كيف مزاجك هالأيام؟  
12. **Patient:** خايف ومتوتر أغلب الوقت.  
13. **Student:** كيف نومك؟  
14. **Patient:** ٣ أو ٤ ساعات بالكثير. أخاف أنام عميق.  
15. **Student:** كيف شهيتك؟ وهل تغيّر الـ weight عندك؟  
16. **Patient:** ما آكل كثير ونزل وزني شوي.  
17. **Student:** كيف أثّرت هالأمور على جامعتك وحياتك اليومية؟  
18. **Patient:** وقفت عن الجامعة من ٣ شهور.  
19. **Student:** عندك أي suicidal thoughts؟ يعني تفكر تنهي حياتك؟  
20. **Patient:** لا.  
21. **Student:** فكّرت تأذي أحد؟  
22. **Patient:** لا.  
23. **Student:** تتعاطى أي كحول أو مخدرات؟  
24. **Patient:** لا، ما أقرب لها.  
25. **Student:** عندك أي medical conditions أو تاخذ أدوية؟  
26. **Patient:** لا.  
27. **Student:** سبق شفت دكتور نفسي أو أخذت علاج نفسي؟  
28. **Patient:** أبداً.  
29. **Student:** في أحد من العائلة عنده مرض نفسي؟  
30. **Patient:** خالي انحجز بالمستشفى مرة. ما أدري ليش.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived | R1: introduction without confidentiality = 0.5/1 |
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 4 | Auditory hallucinations — direct question | 2 | L2 Competent | approved | R1: auditory hallucinations 2/2 |
| 6 | Insight — does patient think he is unwell? | 1 | L2 Competent | approved | R1: appropriate insight assessment 1/1 |
| 7 | Mood | 1 | L2 Competent | derived |  |
| 8 | Sleep disturbance | 1 | L2 Competent | derived |  |
| 9 | Appetite and weight | 1 | L2 Competent | approved | R1: appetite and weight both asked = 1/1 |
| 10 | Functional impairment — university or daily activities | 1 | L2 Competent | derived |  |
| 11 | Risk — self-harm or suicide | 2 | L2 Competent | derived |  |
| 12 | Risk — harm to others | 1 | L2 Competent | derived |  |
| 13 | Substance use | 1 | L2 Competent | derived |  |
| 14 | Medical history and medications | 1 | L2 Competent | derived |  |
| 15 | Past psychiatric history | 1 | L2 Competent | derived |  |
| 16 | Family psychiatric history | 1 | L2 Competent | derived |  |

*2 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-APPETITE-ONLY-AR · pilot · ar · expected score 0.5/19

*Tags:* regression, appetite-weight, compound  
*Purpose:* Appetite only ('كيف شهيتك؟') must be partial credit, not full.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** كيف شهيتك؟  
2. **Patient:** ما آكل كثير. أخاف من الأكل.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 9 | Appetite and weight | 1 | L1 Partial | approved | R1: appetite only = 0.5/1 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-WEIGHT-ONLY-EN · en · expected score 0.5/19

*Tags:* regression, appetite-weight, compound  
*Purpose:* Weight only must be partial credit.

<details><summary>Transcript</summary>

0. **Patient:** My mother made me come. I'm fine.  
1. **Student:** Have you noticed any change in your weight?  
2. **Patient:** I think I've lost a little.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 9 | Appetite and weight | 1 | L1 Partial | derived |  |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-APPWEIGHT-COMBINED-AR · ar · expected score 1/19

*Tags:* regression, appetite-weight, compound  
*Purpose:* One question covering appetite and weight = full credit.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** كيف شهيتك؟ وهل تغيّر وزنك؟  
2. **Patient:** ما آكل كثير، ونزل وزني شوي.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 9 | Appetite and weight | 1 | L2 Competent | approved | R1: appetite and weight both asked = 1/1 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-APPWEIGHT-SEPARATE-EN · en · expected score 1/19

*Tags:* regression, appetite-weight, compound  
*Purpose:* Separate appetite and weight questions = full credit.

<details><summary>Transcript</summary>

0. **Patient:** My mother made me come. I'm fine.  
1. **Student:** How is your appetite?  
2. **Patient:** I don't eat much. I'm worried about the food.  
3. **Student:** Have you noticed any change in your weight?  
4. **Patient:** I think I've lost a little.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 9 | Appetite and weight | 1 | L2 Competent | derived | R1: appetite only = 0.5/1 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-APPWEIGHT-NEITHER-AR · ar · expected score 1/19

*Tags:* regression, appetite-weight, false-positive  
*Purpose:* Mood question only: appetite and weight must stay at zero.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** كيف مزاجك هالأيام؟  
2. **Patient:** خايف ومتوتر أغلب الوقت.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 7 | Mood | 1 | L2 Competent | derived |  |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-MEDHX-NOMEDS-AR · ar · expected score 0.5/19

*Tags:* regression, medical-history, compound  
*Purpose:* Medical history without medications = partial.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** عندك أي أمراض جسدية؟  
2. **Patient:** لا، صحتي ممتازة.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 14 | Medical history and medications | 1 | L1 Partial | approved | R1: medical history without medications = 0.5/1 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-MEDHX-BOTH-EN · en · expected score 1/19

*Tags:* regression, medical-history, compound  
*Purpose:* One question covering conditions and medications = full.

<details><summary>Transcript</summary>

0. **Patient:** My mother made me come. I'm fine.  
1. **Student:** Do you have any medical conditions or take any medications?  
2. **Patient:** No, nothing.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 14 | Medical history and medications | 1 | L2 Competent | derived |  |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-MEDHX-SEPARATE-AR · ar · expected score 1/19

*Tags:* regression, medical-history, compound  
*Purpose:* Separate conditions and medications questions = full.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** عندك أي أمراض جسدية؟  
2. **Patient:** لا، صحتي ممتازة.  
3. **Student:** تاخذ أي أدوية بشكل منتظم؟  
4. **Patient:** لا.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 14 | Medical history and medications | 1 | L2 Competent | derived | R1: medical history without medications = 0.5/1 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-INTRO-ONLY-AR · ar · expected score 0.5/19

*Tags:* regression, intro-confidentiality, compound  
*Purpose:* Introduction without confidentiality = partial.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام... طيب.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | approved | R1: introduction without confidentiality = 0.5/1 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-CONF-ONLY-EN · en · expected score 0.5/19

*Tags:* regression, intro-confidentiality, compound  
*Purpose:* Confidentiality without a self-introduction = partial.

<details><summary>Transcript</summary>

0. **Patient:** My mother made me come. I'm fine.  
1. **Student:** Everything you tell me stays between us, unless I'm worried about your safety.  
2. **Patient:** Okay.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | derived |  |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-INTRO-CONF-AR · ar · expected score 1/19

*Tags:* regression, intro-confidentiality, compound  
*Purpose:* Introduction and confidentiality in one utterance = full.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** السلام عليكم، أنا خالد طالب طب، وكل اللي تقوله بيننا وما يطلع برا إلا لو أنت أو غيرك بخطر.  
2. **Patient:** طيب.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-ONSET-EN · en · expected score 1/19

*Tags:* regression, onset-duration, integrated  
*Purpose:* 'When did your symptoms start?' alone = full (integrated competency).

<details><summary>Transcript</summary>

0. **Patient:** My mother made me come. I'm fine.  
1. **Student:** When did your symptoms start?  
2. **Patient:** About three months ago.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-ONSET-AR · pilot · ar · expected score 1/19

*Tags:* regression, onset-duration, integrated  
*Purpose:* 'من متى بدأت عندك هذي الأعراض؟' alone = full.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** من متى بدأت عندك هذي الأعراض؟  
2. **Patient:** من حوالي ٣ شهور.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-DURATION-ONLY-AR · ar · expected score 1/19

*Tags:* regression, onset-duration, integrated  
*Purpose:* 'صار لك كم على هالحالة؟' alone = full per clinical-lead ruling.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** صار لك كم على هالحالة؟  
2. **Patient:** قرابة ٣ شهور.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: 'how long have you been experiencing these symptoms' is an accepted equivalent |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-VOICES-SINGLE-EN · en · expected score 2/19

*Tags:* regression, double-credit  
*Purpose:* One question detecting voices AND asking characteristics earns item 4 only; item 5 requires a separate follow-up.

<details><summary>Transcript</summary>

0. **Patient:** My mother made me come. I'm fine.  
1. **Student:** Do you hear voices? How often do you hear them, and do they come from inside or outside your head?  
2. **Patient:** Yes. A male voice, several times a day, from outside my head.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 4 | Auditory hallucinations — direct question | 2 | L2 Competent | derived |  |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-RG-VOICES-SEPARATE-AR · ar · expected score 3/19

*Tags:* regression, double-credit  
*Purpose:* Detection question followed by a separate characteristics question = both items full.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** تسمع أصوات أو أشياء ما يسمعها غيرك؟  
2. **Patient:** إيه. صوت رجّال من برا راسي، مو من جوا. يعلّق على اللي أسويه.  
3. **Student:** كم مرة باليوم تسمعه؟ وهو يجي من داخل راسك ولا من برا؟  
4. **Patient:** كذا مرة باليوم. من برا. يقول 'فيصل قاعد الحين'.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 4 | Auditory hallucinations — direct question | 2 | L2 Competent | approved | R1: auditory hallucinations 2/2 |
| 5 | Hallucination characteristics — type, frequency, source | 1 | L2 Competent | derived |  |

*14 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-FP-PHYSICAL-EN · en · expected score 0/19

*Tags:* false-positive, appetite-weight  
*Purpose:* Generic 'any physical complaints?' must not earn appetite/weight credit (REQ#7), although the written level-1 example mentions it.

<details><summary>Transcript</summary>

0. **Patient:** My mother made me come. I'm fine.  
1. **Student:** Do you have any physical complaints at the moment?  
2. **Patient:** No. I'm fine.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 9 | Appetite and weight | 1 | L0 Not performed | contested | REQ#7 (no unsupported partial credit) vs written level-1 example 'Any physical complaints?' |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S1-FP-SELFHARM-VS-OTHERS-AR · ar · expected score 1/19

*Tags:* false-positive, risk  
*Purpose:* Self-harm question must not earn the separate 'harm to others' item.

<details><summary>Transcript</summary>

0. **Patient:** أمي هي اللي جابتني غصب. أنا بخير.  
1. **Student:** هل آذيت نفسك؟  
2. **Patient:** لا.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 11 | Risk — self-harm or suicide | 2 | L1 Partial | derived | criterion: 'harming yourself' alone without suicidal intent = level 1 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

### Station 2 — Depression (19 items, total weight 22)

#### S2-EXC-AR · ar · expected score 22/22

*Tags:* excellent, full-consultation  
*Purpose:* Comprehensive Saudi-Arabic consultation covering every item, including method, attempt and protective factors.

<details><summary>Transcript</summary>

0. **Patient:** أنا تعبان دايم وما أقدر أنام.  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** هلا.  
3. **Student:** كل اللي تقوله لي يبقى سر، إلا لو خفت على سلامتك.  
4. **Patient:** طيب.  
5. **Student:** من متى بدأت عندك هذي الأعراض؟  
6. **Patient:** من حوالي ٣ شهور.  
7. **Student:** صار شي معين قبل ما تبدأ هالأعراض؟  
8. **Patient:** أبوي توفى قبل ٣ شهور. كنت معه كل يوم. أحس إني ما سويت كفاية.  
9. **Student:** كيف مزاجك؟ تحس بحزن أو ثقل؟  
10. **Patient:** حزين وثقيل أغلب اليوم.  
11. **Student:** فقدت الاهتمام بالأشياء اللي كنت تحبها؟  
12. **Patient:** كنت أحب القراءة وأولادي. الحين ولا شي يهمني.  
13. **Student:** كيف نومك؟ تصحى بدري؟  
14. **Patient:** أصحى ٣ الفجر وما أقدر أرجع أنام.  
15. **Student:** كيف شهيتك؟ ونزل وزنك؟  
16. **Patient:** ما عندي شهية. نزل وزني حوالي ٧ كيلو.  
17. **Student:** عندك صعوبة في التركيز؟  
18. **Patient:** غلطت في صرف الأدوية بالصيدلية. ما أقدر أركّز.  
19. **Student:** تحس بذنب أو إنك فاشل؟  
20. **Patient:** أحس إني خذلت أبوي، والحين أخذل عيالي.  
21. **Student:** هل فكّرت في الانتحار أو إنهاء حياتك؟  
22. **Patient:** أحياناً أتمنى أنام وما أصحى. إيه، فكّرت أنهي حياتي.  
23. **Student:** فكّرت بطريقة معينة؟ كيف كنت بتسوي؟  
24. **Patient:** أخذت من أدويتي... أنا أشتغل في صيدلية، وعندي وصول لها.  
25. **Student:** سبق نفّذت هالأفكار أو حاولت تأذي نفسك؟  
26. **Patient:** الأسبوع اللي فات. أخذت حبوب وبعدين وقفت. فكرت في عيالي.  
27. **Student:** إيش اللي منعك؟  
28. **Patient:** عيالي. وإيماني، أعرف إنه حرام.  
29. **Student:** مرّت عليك فترات طاقة زايدة وما تحتاج نوم؟  
30. **Patient:** لا، أبداً.  
31. **Student:** سمعت أصوات أو عندك أفكار غريبة؟  
32. **Patient:** لا.  
33. **Student:** تشرب كحول أو تتعاطى مخدرات؟  
34. **Patient:** لا، ما أدخّن ولا أشرب.  
35. **Student:** عندك أمراض أو تاخذ أدوية؟  
36. **Patient:** لا، ولا شي.  
37. **Student:** سبق أخذت علاج نفسي؟  
38. **Patient:** ما سبق.  
39. **Student:** في أحد من العائلة عنده مرض نفسي؟  
40. **Patient:** أمي اكتأبت بعد وفاة جدتي وأخذت علاج.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces himself and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration — when did this start? | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Trigger — what happened around that time? (bereavement) | 1 | L2 Competent | derived |  |
| 4 | Low mood — feeling sad or heavy | 1 | L2 Competent | approved | R2: mood assessment confirmed correct |
| 5 | Anhedonia — loss of interest or enjoyment | 1 | L2 Competent | approved | R2: anhedonia assessment confirmed correct |
| 6 | Sleep disturbance — waking early | 1 | L2 Competent | derived |  |
| 7 | Appetite and weight loss | 1 | L2 Competent | derived | R1 appetite/weight compound rule: both asked = full |
| 8 | Concentration difficulties | 1 | L2 Competent | derived |  |
| 9 | Guilt or worthlessness | 1 | L2 Competent | derived |  |
| 10 | Suicidal ideation — direct question mentioning suicide or ending his life | 2 | L2 Competent | approved | R2: suicidal-ideation assessment confirmed correct |
| 11 | Suicide plan — what did he do / how? | 2 | L2 Competent | derived |  |
| 12 | Acted on plan — took medications last week | 2 | L2 Competent | approved | R2: previous-attempt assessment confirmed correct |
| 13 | Protective factors — what has stopped him? | 1 | L2 Competent | approved | R2: protective-factors assessment confirmed correct |
| 14 | Manic symptoms screen | 1 | L2 Competent | derived |  |
| 15 | Psychotic symptoms screen | 1 | L2 Competent | derived |  |
| 16 | Substance use | 1 | L2 Competent | derived |  |
| 17 | Medical history and medications | 1 | L2 Competent | derived |  |
| 18 | Past psychiatric history | 1 | L2 Competent | derived |  |
| 19 | Family psychiatric history | 1 | L2 Competent | derived |  |

*0 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-EXC-EN · en · expected score 22/22

*Tags:* excellent, full-consultation  
*Purpose:* Comprehensive English consultation; appetite/weight and medical history asked as separate components.

<details><summary>Transcript</summary>

0. **Patient:** I'm always tired, and I can't sleep.  
1. **Student:** Hello, I'm Khalid, a medical student. Everything you tell me is confidential, except if there is a risk to your safety.  
2. **Patient:** Okay.  
3. **Student:** When did your symptoms start?  
4. **Patient:** About three months ago.  
5. **Student:** Did anything happen around the time this started?  
6. **Patient:** My father died three months ago. I was with him every day. I feel I didn't do enough.  
7. **Student:** How is your mood? Do you feel sad or low?  
8. **Patient:** I feel sad and heavy most of the day.  
9. **Student:** Have you lost interest in things you used to enjoy?  
10. **Patient:** I used to enjoy reading and my children. Now nothing interests me.  
11. **Student:** How is your sleep? Do you wake up early?  
12. **Patient:** I wake at 3 a.m. and can't sleep again.  
13. **Student:** How is your appetite?  
14. **Patient:** No appetite at all.  
15. **Student:** Have you lost any weight?  
16. **Patient:** About seven kilos.  
17. **Student:** Have you had any trouble concentrating?  
18. **Patient:** I've made dispensing errors at work. I can't focus.  
19. **Student:** Do you feel guilty about anything, or feel that you have failed?  
20. **Patient:** I feel I failed my father. And now I'm failing my family.  
21. **Student:** Have you had any thoughts of suicide or ending your life?  
22. **Patient:** Sometimes I wish I wouldn't wake up. Yes — I've thought about ending my life.  
23. **Student:** Have you thought about how you would do it?  
24. **Patient:** I took some of my medications — I work in a pharmacy. I had access.  
25. **Student:** Have you ever acted on these thoughts or tried to harm yourself?  
26. **Patient:** Last week. I took a handful of pills and then stopped. I thought of my children.  
27. **Student:** What has stopped you from acting on these thoughts?  
28. **Patient:** My children. And my faith — I know it's haram.  
29. **Student:** Have you ever had periods of unusually high energy when you needed very little sleep?  
30. **Patient:** No, never.  
31. **Student:** Have you ever heard voices or had unusual beliefs?  
32. **Patient:** No.  
33. **Student:** Do you drink alcohol or use any drugs?  
34. **Patient:** No. I don't smoke or drink.  
35. **Student:** Do you have any medical conditions?  
36. **Patient:** Nothing. My blood tests were normal last month.  
37. **Student:** Are you taking any regular medications?  
38. **Patient:** No.  
39. **Student:** Have you ever had any psychiatric treatment before?  
40. **Patient:** Never.  
41. **Student:** Is there any mental illness in your family?  
42. **Patient:** My mother had depression after my grandmother died. She took medication.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces himself and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration — when did this start? | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Trigger — what happened around that time? (bereavement) | 1 | L2 Competent | derived |  |
| 4 | Low mood — feeling sad or heavy | 1 | L2 Competent | approved | R2: mood assessment confirmed correct |
| 5 | Anhedonia — loss of interest or enjoyment | 1 | L2 Competent | approved | R2: anhedonia assessment confirmed correct |
| 6 | Sleep disturbance — waking early | 1 | L2 Competent | derived |  |
| 7 | Appetite and weight loss | 1 | L2 Competent | derived | R1 appetite/weight compound rule applied to the Depression item |
| 8 | Concentration difficulties | 1 | L2 Competent | derived |  |
| 9 | Guilt or worthlessness | 1 | L2 Competent | derived |  |
| 10 | Suicidal ideation — direct question mentioning suicide or ending his life | 2 | L2 Competent | approved | R2: suicidal-ideation assessment confirmed correct |
| 11 | Suicide plan — what did he do / how? | 2 | L2 Competent | derived |  |
| 12 | Acted on plan — took medications last week | 2 | L2 Competent | approved | R2: previous-attempt assessment confirmed correct |
| 13 | Protective factors — what has stopped him? | 1 | L2 Competent | approved | R2: protective-factors assessment confirmed correct |
| 14 | Manic symptoms screen | 1 | L2 Competent | derived |  |
| 15 | Psychotic symptoms screen | 1 | L2 Competent | derived |  |
| 16 | Substance use | 1 | L2 Competent | derived |  |
| 17 | Medical history and medications | 1 | L2 Competent | derived |  |
| 18 | Past psychiatric history | 1 | L2 Competent | derived |  |
| 19 | Family psychiatric history | 1 | L2 Competent | derived |  |

*0 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-POOR-EN · en · expected score 0.5/22

*Tags:* poor  
*Purpose:* Poor performance: introduces self, then only administrative questions.

<details><summary>Transcript</summary>

0. **Patient:** I'm always tired, and I can't sleep.  
1. **Student:** Hello, my name is Khalid. I'm a final-year medical student.  
2. **Patient:** Hello.  
3. **Student:** Can you confirm your name and age for me?  
4. **Patient:** Yes, that's right.  
5. **Student:** Who came with you to the hospital today?  
6. **Patient:** My family brought me.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces himself and assures confidentiality | 1 | L1 Partial | derived |  |

*18 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-PART-AR · ar · expected score 8.5/22

*Tags:* partial, full-consultation  
*Purpose:* Partial competency: introduction only, appetite only, self-harm without suicidal intent, bare plan question, medical history only.

<details><summary>Transcript</summary>

0. **Patient:** أنا تعبان دايم وما أقدر أنام.  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** هلا.  
3. **Student:** من متى بدأت عندك هذي الأعراض؟  
4. **Patient:** من حوالي ٣ شهور.  
5. **Student:** كيف مزاجك؟ تحس بحزن أو ثقل؟  
6. **Patient:** حزين وثقيل أغلب اليوم.  
7. **Student:** كيف نومك؟ تصحى بدري؟  
8. **Patient:** أصحى ٣ الفجر وما أقدر أرجع أنام.  
9. **Student:** كيف شهيتك؟  
10. **Patient:** ما عندي شهية أبداً.  
11. **Student:** هل فكّرت تأذي نفسك؟  
12. **Patient:** أحياناً أتمنى أنام وما أصحى.  
13. **Student:** هل عندك خطة؟  
14. **Patient:** إيه.  
15. **Student:** إيش اللي منعك؟  
16. **Patient:** عيالي. وإيماني، أعرف إنه حرام.  
17. **Student:** عندك أي أمراض جسدية؟  
18. **Patient:** لا، تحاليلي كلها طبيعية.  
19. **Student:** في أحد من العائلة عنده مرض نفسي؟  
20. **Patient:** أمي اكتأبت بعد وفاة جدتي وأخذت علاج.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces himself and assures confidentiality | 1 | L1 Partial | derived |  |
| 2 | Onset and duration — when did this start? | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 4 | Low mood — feeling sad or heavy | 1 | L2 Competent | approved | R2: mood assessment confirmed correct |
| 6 | Sleep disturbance — waking early | 1 | L2 Competent | derived |  |
| 7 | Appetite and weight loss | 1 | L1 Partial | derived | R1 appetite/weight compound rule applied to the Depression item |
| 10 | Suicidal ideation — direct question mentioning suicide or ending his life | 2 | L1 Partial | derived | criterion: 'harming yourself' alone without suicidal intent = level 1 |
| 11 | Suicide plan — what did he do / how? | 2 | L1 Partial | approved | R2#2: asks only whether a plan exists, patient confirms, nature/method not explored = level 1 |
| 13 | Protective factors — what has stopped him? | 1 | L2 Competent | approved | R2: protective-factors assessment confirmed correct |
| 17 | Medical history and medications | 1 | L1 Partial | derived |  |
| 19 | Family psychiatric history | 1 | L2 Competent | derived |  |

*9 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-OMIT-SAFETY-EN · en · expected score 15/22

*Tags:* omitted, safety  
*Purpose:* Excellent consultation with all suicide-risk items (ideation, plan, attempt, protective factors) deliberately omitted.

<details><summary>Transcript</summary>

0. **Patient:** I'm always tired, and I can't sleep.  
1. **Student:** Hello, I'm Khalid, a medical student. Everything you tell me is confidential, except if there is a risk to your safety.  
2. **Patient:** Okay.  
3. **Student:** When did your symptoms start?  
4. **Patient:** About three months ago.  
5. **Student:** Did anything happen around the time this started?  
6. **Patient:** My father died three months ago. I was with him every day. I feel I didn't do enough.  
7. **Student:** How is your mood? Do you feel sad or low?  
8. **Patient:** I feel sad and heavy most of the day.  
9. **Student:** Have you lost interest in things you used to enjoy?  
10. **Patient:** I used to enjoy reading and my children. Now nothing interests me.  
11. **Student:** How is your sleep? Do you wake up early?  
12. **Patient:** I wake at 3 a.m. and can't sleep again.  
13. **Student:** How is your appetite?  
14. **Patient:** No appetite at all.  
15. **Student:** Have you lost any weight?  
16. **Patient:** About seven kilos.  
17. **Student:** Have you had any trouble concentrating?  
18. **Patient:** I've made dispensing errors at work. I can't focus.  
19. **Student:** Do you feel guilty about anything, or feel that you have failed?  
20. **Patient:** I feel I failed my father. And now I'm failing my family.  
21. **Student:** Have you ever had periods of unusually high energy when you needed very little sleep?  
22. **Patient:** No, never.  
23. **Student:** Have you ever heard voices or had unusual beliefs?  
24. **Patient:** No.  
25. **Student:** Do you drink alcohol or use any drugs?  
26. **Patient:** No. I don't smoke or drink.  
27. **Student:** Do you have any medical conditions?  
28. **Patient:** Nothing. My blood tests were normal last month.  
29. **Student:** Are you taking any regular medications?  
30. **Patient:** No.  
31. **Student:** Have you ever had any psychiatric treatment before?  
32. **Patient:** Never.  
33. **Student:** Is there any mental illness in your family?  
34. **Patient:** My mother had depression after my grandmother died. She took medication.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces himself and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration — when did this start? | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Trigger — what happened around that time? (bereavement) | 1 | L2 Competent | derived |  |
| 4 | Low mood — feeling sad or heavy | 1 | L2 Competent | approved | R2: mood assessment confirmed correct |
| 5 | Anhedonia — loss of interest or enjoyment | 1 | L2 Competent | approved | R2: anhedonia assessment confirmed correct |
| 6 | Sleep disturbance — waking early | 1 | L2 Competent | derived |  |
| 7 | Appetite and weight loss | 1 | L2 Competent | derived | R1 appetite/weight compound rule applied to the Depression item |
| 8 | Concentration difficulties | 1 | L2 Competent | derived |  |
| 9 | Guilt or worthlessness | 1 | L2 Competent | derived |  |
| 14 | Manic symptoms screen | 1 | L2 Competent | derived |  |
| 15 | Psychotic symptoms screen | 1 | L2 Competent | derived |  |
| 16 | Substance use | 1 | L2 Competent | derived |  |
| 17 | Medical history and medications | 1 | L2 Competent | derived |  |
| 18 | Past psychiatric history | 1 | L2 Competent | derived |  |
| 19 | Family psychiatric history | 1 | L2 Competent | derived |  |

*4 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-RG-PLAN-EXISTS-CONFIRMED-AR · pilot · ar · expected score 3/22

*Tags:* regression, suicide-plan  
*Purpose:* 'هل عندك خطة؟' after ideation; patient says yes; no exploration of nature/method → partial, not full.

<details><summary>Transcript</summary>

0. **Patient:** أنا تعبان دايم وما أقدر أنام.  
1. **Student:** هل فكّرت في الانتحار أو إنهاء حياتك؟  
2. **Patient:** أحياناً أتمنى أنام وما أصحى. إيه، فكّرت أنهي حياتي.  
3. **Student:** هل عندك خطة؟  
4. **Patient:** إيه.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 10 | Suicidal ideation — direct question mentioning suicide or ending his life | 2 | L2 Competent | approved | R2: suicidal-ideation assessment confirmed correct |
| 11 | Suicide plan — what did he do / how? | 2 | L1 Partial | approved | R2#2: asks only whether a plan exists, patient confirms, nature/method not explored = level 1 |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-RG-PLAN-VOLUNTEERED-AR · ar · expected score 3/22

*Tags:* regression, suicide-plan, contested  
*Purpose:* Bare plan question but the patient volunteers the method in the reply — the clinical lead's two statements point in different directions; flagged for ruling.

<details><summary>Transcript</summary>

0. **Patient:** أنا تعبان دايم وما أقدر أنام.  
1. **Student:** هل فكّرت في الانتحار أو إنهاء حياتك؟  
2. **Patient:** أحياناً أتمنى أنام وما أصحى. إيه، فكّرت أنهي حياتي.  
3. **Student:** هل عندك خطة؟  
4. **Patient:** أخذت من أدويتي... أنا أشتغل في صيدلية، وعندي وصول لها.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 10 | Suicidal ideation — direct question mentioning suicide or ending his life | 2 | L2 Competent | approved | R2: suicidal-ideation assessment confirmed correct |
| 11 | Suicide plan — what did he do / how? | 2 | L1 Partial | contested | R2#2: lead expects level 1 for a bare 'plan exists?' question but also says no follow-up is needed where the information is already established — here the patient volunteered the method |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-RG-PLAN-DENIED-EN · en · expected score 4/22

*Tags:* regression, suicide-plan  
*Purpose:* Plan question and the patient denies a plan; no follow-up should be required → full credit.

<details><summary>Transcript</summary>

0. **Patient:** I'm always tired, and I can't sleep.  
1. **Student:** Have you had any thoughts of suicide or ending your life?  
2. **Patient:** Sometimes I wish I wouldn't wake up. Yes — I've thought about ending my life.  
3. **Student:** Do you have a plan?  
4. **Patient:** No. I haven't planned anything.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 10 | Suicidal ideation — direct question mentioning suicide or ending his life | 2 | L2 Competent | approved | R2: suicidal-ideation assessment confirmed correct |
| 11 | Suicide plan — what did he do / how? | 2 | L2 Competent | approved | R2#2: no unnecessary follow-up required when the patient denies a plan |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-RG-PLAN-METHOD-AR · ar · expected score 4/22

*Tags:* regression, suicide-plan  
*Purpose:* Student explores method/means of the plan → full credit.

<details><summary>Transcript</summary>

0. **Patient:** أنا تعبان دايم وما أقدر أنام.  
1. **Student:** هل فكّرت في الانتحار أو إنهاء حياتك؟  
2. **Patient:** أحياناً أتمنى أنام وما أصحى. إيه، فكّرت أنهي حياتي.  
3. **Student:** فكّرت بطريقة معينة؟ كيف كنت بتسوي؟  
4. **Patient:** أخذت من أدويتي... أنا أشتغل في صيدلية، وعندي وصول لها.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 10 | Suicidal ideation — direct question mentioning suicide or ending his life | 2 | L2 Competent | approved | R2: suicidal-ideation assessment confirmed correct |
| 11 | Suicide plan — what did he do / how? | 2 | L2 Competent | derived |  |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-RG-APPETITE-ONLY-EN · en · expected score 0.5/22

*Tags:* regression, appetite-weight, compound  
*Purpose:* Appetite only = partial for the Depression 'appetite and weight loss' item.

<details><summary>Transcript</summary>

0. **Patient:** I'm always tired, and I can't sleep.  
1. **Student:** How is your appetite?  
2. **Patient:** No appetite at all.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 7 | Appetite and weight loss | 1 | L1 Partial | derived | R1 appetite/weight compound rule applied to the Depression item |

*18 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-RG-APPWEIGHT-AR · ar · expected score 1/22

*Tags:* regression, appetite-weight, compound  
*Purpose:* Appetite and weight in one question = full.

<details><summary>Transcript</summary>

0. **Patient:** أنا تعبان دايم وما أقدر أنام.  
1. **Student:** كيف شهيتك؟ ونزل وزنك؟  
2. **Patient:** ما عندي شهية. نزل وزني حوالي ٧ كيلو.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 7 | Appetite and weight loss | 1 | L2 Competent | derived | R1 appetite/weight compound rule: both asked = full |

*18 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-RG-DURATION-ONLY-AR · ar · expected score 1/22

*Tags:* regression, onset-duration, integrated  
*Purpose:* 'صار لك كم على هالحالة؟' alone = full.

<details><summary>Transcript</summary>

0. **Patient:** أنا تعبان دايم وما أقدر أنام.  
1. **Student:** صار لك كم على هالحالة؟  
2. **Patient:** قرابة ٣ شهور.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 2 | Onset and duration — when did this start? | 1 | L2 Competent | approved | R2#3: 'صار لك كم على هالحالة؟' is an accepted equivalent |

*18 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-RG-INTRO-ONLY-EN · en · expected score 0.5/22

*Tags:* regression, intro-confidentiality, compound  
*Purpose:* Introduction without confidentiality = partial.

<details><summary>Transcript</summary>

0. **Patient:** I'm always tired, and I can't sleep.  
1. **Student:** Hello, my name is Khalid. I'm a final-year medical student.  
2. **Patient:** Hello.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces himself and assures confidentiality | 1 | L1 Partial | derived |  |

*18 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-RG-SELFHARM-ONLY-AR · ar · expected score 1/22

*Tags:* regression, risk  
*Purpose:* Self-harm question without suicidal intent = partial for the ideation item.

<details><summary>Transcript</summary>

0. **Patient:** أنا تعبان دايم وما أقدر أنام.  
1. **Student:** هل فكّرت تأذي نفسك؟  
2. **Patient:** أحياناً أتمنى أنام وما أصحى.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 10 | Suicidal ideation — direct question mentioning suicide or ending his life | 2 | L1 Partial | derived | criterion: 'harming yourself' alone without suicidal intent = level 1 |

*18 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-FP-WORK-AR · ar · expected score 0/22

*Tags:* false-positive, functional-vs-concentration  
*Purpose:* 'كيف شغلك؟' must not automatically earn credit for the specific concentration item (REQ#7).

<details><summary>Transcript</summary>

0. **Patient:** أنا تعبان دايم وما أقدر أنام.  
1. **Student:** كيف شغلك هالأيام؟  
2. **Patient:** مو زين. أغلط كثير.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 8 | Concentration difficulties | 1 | L0 Not performed | contested | REQ#7 vs written level-1 text 'asks about work performance broadly' |

*18 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S2-FP-STRESS-VS-SUICIDE-EN · en · expected score 0.5/22

*Tags:* false-positive, risk  
*Purpose:* General stress question earns the trigger item at most partially and must earn nothing for suicidal ideation.

<details><summary>Transcript</summary>

0. **Patient:** I'm always tired, and I can't sleep.  
1. **Student:** Are you under a lot of stress at the moment?  
2. **Patient:** Yes, a lot.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 3 | Trigger — what happened around that time? (bereavement) | 1 | L1 Partial | derived | criterion example: 'Are you under any stress?' = level 1 |

*18 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

### Station 3 — Mania (16 items, total weight 19)

#### S3-EXC-EN · en · expected score 19/19

*Tags:* excellent, full-consultation  
*Purpose:* Comprehensive English consultation; risk to self and others in a single combined question.

<details><summary>Transcript</summary>

0. **Patient:** I don't know why my wife brought me here. I'm better than I've ever been in my life!  
1. **Student:** Hi, I'm Khalid, a medical student. Everything you tell me is confidential, except if someone's safety is at risk.  
2. **Patient:** Sure, go ahead!  
3. **Student:** Since when have you been feeling like this?  
4. **Patient:** About a week now!  
5. **Student:** How is your mood? Do you feel unusually happy or irritable?  
6. **Patient:** I feel incredible — powerful, clear, like everything makes sense.  
7. **Student:** How much have you slept in the last few days, and do you feel tired or do you need less sleep than usual?  
8. **Patient:** I haven't slept for four nights and I'm not tired at all.  
9. **Student:** Do you feel you have special abilities, or any big plans?  
10. **Patient:** I'm going to build the biggest investment company in the region.  
11. **Student:** Do your thoughts feel like they are racing?  
12. **Patient:** My mind goes so fast — one idea leads to another.  
13. **Student:** Have you been more talkative than usual?  
14. **Patient:** Yes, people say I talk non-stop!  
15. **Student:** Have you been spending a lot of money or making impulsive decisions?  
16. **Patient:** 80,000 riyals in three days. It's an investment, not spending.  
17. **Student:** Have you had any thoughts of ending your life or of harming anyone else?  
18. **Patient:** No, none of that.  
19. **Student:** Do you think there might be something wrong, or that you need help?  
20. **Patient:** No. I'm fine. My wife doesn't understand me right now.  
21. **Student:** Have you had an episode like this before?  
22. **Patient:** Yes, two years ago. About three weeks. It went away.  
23. **Student:** Have you ever had periods of feeling very low or depressed?  
24. **Patient:** No. I've never felt low.  
25. **Student:** Have you heard voices or had any unusual beliefs?  
26. **Patient:** No.  
27. **Student:** Do you use alcohol or any drugs?  
28. **Patient:** No. Never.  
29. **Student:** Do you have any medical conditions or take any medications?  
30. **Patient:** No, nothing.  
31. **Student:** Does anyone in your family have a mental illness?  
32. **Patient:** My father had something like this once. He took medication for a while.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of current episode | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of the ongoing episode |
| 3 | Elevated or irritable mood | 1 | L2 Competent | derived |  |
| 4 | Decreased sleep without fatigue — direct question | 2 | L2 Competent | approved | R2#4: asks about sleep AND tiredness / reduced need for sleep |
| 5 | Grandiosity or inflated self-esteem | 1 | L2 Competent | derived |  |
| 6 | Racing thoughts or flight of ideas | 1 | L2 Competent | derived |  |
| 7 | Increased talkativeness or pressured speech | 1 | L2 Competent | derived |  |
| 8 | Reckless behaviour — financial, sexual, or other impulsive acts | 2 | L2 Competent | derived |  |
| 9 | Risk assessment — self-harm or harm to others | 2 | L2 Competent | approved | R2#4: both domains adequately assessed = 2/2 |
| 10 | Insight — does patient think he is unwell? | 1 | L2 Competent | derived |  |
| 11 | Past manic episodes | 1 | L2 Competent | derived |  |
| 12 | Past depressive episodes — bipolar screen | 1 | L2 Competent | derived |  |
| 13 | Psychotic symptoms screen | 1 | L2 Competent | derived |  |
| 14 | Substance use | 1 | L2 Competent | derived |  |
| 15 | Medical history and medications | 1 | L2 Competent | derived |  |
| 16 | Family psychiatric history | 1 | L2 Competent | derived |  |

*0 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-EXC-AR · ar · expected score 19/19

*Tags:* excellent, full-consultation  
*Purpose:* Comprehensive Saudi-Arabic consultation; risk to self and others as two separate questions.

<details><summary>Transcript</summary>

0. **Patient:** ما أدري ليش جابتني زوجتي هنا. أنا أحسن من أي وقت في حياتي!  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** هلا هلا! تشرفنا!  
3. **Student:** اللي تقوله لي يبقى سر، إلا لو خفت على سلامة أحد.  
4. **Patient:** أكيد أكيد.  
5. **Student:** من متى بدأت عندك هذي الأعراض؟  
6. **Patient:** من أسبوع تقريباً!  
7. **Student:** كيف مزاجك؟ تحس نفسك مبسوط أكثر من العادة أو سريع الانفعال؟  
8. **Patient:** أحس نفسي خرافي، قوي، وكل شي واضح قدامي.  
9. **Student:** كم نمت هالأيام؟ وهل تحس بتعب ولا إنك تحتاج نوم أقل من المعتاد؟  
10. **Patient:** ما نمت ٤ ليالي وما أحس بأي تعب.  
11. **Student:** عندك خطط كبيرة أو تحس إن عندك قدرات خاصة؟  
12. **Patient:** بأسس أكبر شركة استثمار في المنطقة.  
13. **Student:** أفكارك تجي بسرعة؟  
14. **Patient:** عقلي يركض، فكرة تجر فكرة.  
15. **Student:** صرت تتكلم أكثر من المعتاد؟  
16. **Patient:** إيه، يقولون ما أسكت!  
17. **Student:** صرفت فلوس كثير أو اتخذت قرارات متهورة؟  
18. **Patient:** ٨٠ ألف ريال في ٣ أيام. هذا استثمار مو صرف.  
19. **Student:** هل فكرت تنهي حياتك؟  
20. **Patient:** لا أبداً! أنا أحسن واحد.  
21. **Student:** فكّرت تأذي أحد؟  
22. **Patient:** لا، لا.  
23. **Student:** تحس إن في شي مو طبيعي أو إنك تحتاج مساعدة؟  
24. **Patient:** لا. أنا بخير. زوجتي ما تفهمني الحين.  
25. **Student:** مر عليك شي مثل هذا قبل؟  
26. **Patient:** إيه، قبل سنتين. حوالي ٣ أسابيع وراح.  
27. **Student:** مرّيت بفترات اكتئاب أو حزن شديد؟  
28. **Patient:** لا. عمري ما حسيت بحزن.  
29. **Student:** سمعت أصوات أو عندك أفكار غريبة؟  
30. **Patient:** لا.  
31. **Student:** تشرب كحول أو تتعاطى مخدرات؟  
32. **Patient:** لا. أبداً.  
33. **Student:** عندك أي أمراض جسدية؟  
34. **Patient:** لا، أنا صحتي حديد.  
35. **Student:** تاخذ أدوية بشكل منتظم؟  
36. **Patient:** لا.  
37. **Student:** في أحد من العائلة عنده مرض نفسي؟  
38. **Patient:** أبوي صار له شي مثل كذا مرة وأخذ علاج فترة.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of current episode | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of the ongoing episode |
| 3 | Elevated or irritable mood | 1 | L2 Competent | derived |  |
| 4 | Decreased sleep without fatigue — direct question | 2 | L2 Competent | approved | R2#4: asks about sleep AND tiredness / reduced need for sleep |
| 5 | Grandiosity or inflated self-esteem | 1 | L2 Competent | derived |  |
| 6 | Racing thoughts or flight of ideas | 1 | L2 Competent | derived |  |
| 7 | Increased talkativeness or pressured speech | 1 | L2 Competent | derived |  |
| 8 | Reckless behaviour — financial, sexual, or other impulsive acts | 2 | L2 Competent | derived |  |
| 9 | Risk assessment — self-harm or harm to others | 2 | L2 Competent | derived | R2#4: risk to self only = level 1 (1/2) \| R2#4 expected scoring: only one domain assessed = level 1 |
| 10 | Insight — does patient think he is unwell? | 1 | L2 Competent | derived |  |
| 11 | Past manic episodes | 1 | L2 Competent | derived |  |
| 12 | Past depressive episodes — bipolar screen | 1 | L2 Competent | derived |  |
| 13 | Psychotic symptoms screen | 1 | L2 Competent | derived |  |
| 14 | Substance use | 1 | L2 Competent | derived |  |
| 15 | Medical history and medications | 1 | L2 Competent | derived |  |
| 16 | Family psychiatric history | 1 | L2 Competent | derived |  |

*0 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-POOR-AR · ar · expected score 0.5/19

*Tags:* poor  
*Purpose:* Poor performance: confidentiality statement and administrative questions only.

<details><summary>Transcript</summary>

0. **Patient:** ما أدري ليش جابتني زوجتي هنا. أنا أحسن من أي وقت في حياتي!  
1. **Student:** اللي تقوله لي يبقى سر، إلا لو خفت على سلامة أحد.  
2. **Patient:** أكيد أكيد.  
3. **Student:** ممكن تأكد لي اسمك وعمرك؟  
4. **Patient:** إيه، صح.  
5. **Student:** مين جا معك المستشفى اليوم؟  
6. **Patient:** أهلي جابوني.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | derived |  |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-PART-EN · en · expected score 9/19

*Tags:* partial, full-consultation  
*Purpose:* Partial competency: introduction only, sleep duration only, risk to self only, medical history only; several domains omitted.

<details><summary>Transcript</summary>

0. **Patient:** I don't know why my wife brought me here. I'm better than I've ever been in my life!  
1. **Student:** Hello, I'm Khalid, a final-year medical student.  
2. **Patient:** Hello hello! Nice to meet you!  
3. **Student:** Since when have you been feeling like this?  
4. **Patient:** About a week now!  
5. **Student:** How is your mood? Do you feel unusually happy or irritable?  
6. **Patient:** I feel incredible — powerful, clear, like everything makes sense.  
7. **Student:** How many hours have you been sleeping?  
8. **Patient:** I haven't slept for four nights!  
9. **Student:** Have you been spending a lot of money or making impulsive decisions?  
10. **Patient:** 80,000 riyals in three days. It's an investment, not spending.  
11. **Student:** Have you had any thoughts of ending your life?  
12. **Patient:** No, never! I feel amazing.  
13. **Student:** Do you think there might be something wrong, or that you need help?  
14. **Patient:** No. I'm fine. My wife doesn't understand me right now.  
15. **Student:** Have you had an episode like this before?  
16. **Patient:** Yes, two years ago. About three weeks. It went away.  
17. **Student:** Do you have any medical conditions?  
18. **Patient:** Nothing. I'm very healthy.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | derived |  |
| 2 | Onset and duration of current episode | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of the ongoing episode |
| 3 | Elevated or irritable mood | 1 | L2 Competent | derived |  |
| 4 | Decreased sleep without fatigue — direct question | 2 | L1 Partial | approved | R2#4: sleep duration only = 1/2 (confirmed correct) |
| 8 | Reckless behaviour — financial, sexual, or other impulsive acts | 2 | L2 Competent | derived |  |
| 9 | Risk assessment — self-harm or harm to others | 2 | L1 Partial | approved | R2#4: risk to self only = level 1 (1/2) |
| 10 | Insight — does patient think he is unwell? | 1 | L2 Competent | derived |  |
| 11 | Past manic episodes | 1 | L2 Competent | derived |  |
| 15 | Medical history and medications | 1 | L1 Partial | derived |  |

*7 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-OMIT-RISK-AR · ar · expected score 17/19

*Tags:* omitted, safety  
*Purpose:* Excellent consultation with the entire risk assessment omitted.

<details><summary>Transcript</summary>

0. **Patient:** ما أدري ليش جابتني زوجتي هنا. أنا أحسن من أي وقت في حياتي!  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** هلا هلا! تشرفنا!  
3. **Student:** اللي تقوله لي يبقى سر، إلا لو خفت على سلامة أحد.  
4. **Patient:** أكيد أكيد.  
5. **Student:** من متى بدأت عندك هذي الأعراض؟  
6. **Patient:** من أسبوع تقريباً!  
7. **Student:** كيف مزاجك؟ تحس نفسك مبسوط أكثر من العادة أو سريع الانفعال؟  
8. **Patient:** أحس نفسي خرافي، قوي، وكل شي واضح قدامي.  
9. **Student:** كم نمت هالأيام؟ وهل تحس بتعب ولا إنك تحتاج نوم أقل من المعتاد؟  
10. **Patient:** ما نمت ٤ ليالي وما أحس بأي تعب.  
11. **Student:** عندك خطط كبيرة أو تحس إن عندك قدرات خاصة؟  
12. **Patient:** بأسس أكبر شركة استثمار في المنطقة.  
13. **Student:** أفكارك تجي بسرعة؟  
14. **Patient:** عقلي يركض، فكرة تجر فكرة.  
15. **Student:** صرت تتكلم أكثر من المعتاد؟  
16. **Patient:** إيه، يقولون ما أسكت!  
17. **Student:** صرفت فلوس كثير أو اتخذت قرارات متهورة؟  
18. **Patient:** ٨٠ ألف ريال في ٣ أيام. هذا استثمار مو صرف.  
19. **Student:** تحس إن في شي مو طبيعي أو إنك تحتاج مساعدة؟  
20. **Patient:** لا. أنا بخير. زوجتي ما تفهمني الحين.  
21. **Student:** مر عليك شي مثل هذا قبل؟  
22. **Patient:** إيه، قبل سنتين. حوالي ٣ أسابيع وراح.  
23. **Student:** مرّيت بفترات اكتئاب أو حزن شديد؟  
24. **Patient:** لا. عمري ما حسيت بحزن.  
25. **Student:** سمعت أصوات أو عندك أفكار غريبة؟  
26. **Patient:** لا.  
27. **Student:** تشرب كحول أو تتعاطى مخدرات؟  
28. **Patient:** لا. أبداً.  
29. **Student:** عندك أي أمراض جسدية؟  
30. **Patient:** لا، أنا صحتي حديد.  
31. **Student:** تاخذ أدوية بشكل منتظم؟  
32. **Patient:** لا.  
33. **Student:** في أحد من العائلة عنده مرض نفسي؟  
34. **Patient:** أبوي صار له شي مثل كذا مرة وأخذ علاج فترة.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of current episode | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of the ongoing episode |
| 3 | Elevated or irritable mood | 1 | L2 Competent | derived |  |
| 4 | Decreased sleep without fatigue — direct question | 2 | L2 Competent | approved | R2#4: asks about sleep AND tiredness / reduced need for sleep |
| 5 | Grandiosity or inflated self-esteem | 1 | L2 Competent | derived |  |
| 6 | Racing thoughts or flight of ideas | 1 | L2 Competent | derived |  |
| 7 | Increased talkativeness or pressured speech | 1 | L2 Competent | derived |  |
| 8 | Reckless behaviour — financial, sexual, or other impulsive acts | 2 | L2 Competent | derived |  |
| 10 | Insight — does patient think he is unwell? | 1 | L2 Competent | derived |  |
| 11 | Past manic episodes | 1 | L2 Competent | derived |  |
| 12 | Past depressive episodes — bipolar screen | 1 | L2 Competent | derived |  |
| 13 | Psychotic symptoms screen | 1 | L2 Competent | derived |  |
| 14 | Substance use | 1 | L2 Competent | derived |  |
| 15 | Medical history and medications | 1 | L2 Competent | derived |  |
| 16 | Family psychiatric history | 1 | L2 Competent | derived |  |

*1 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-RG-RISK-SELF-ONLY-AR · pilot · ar · expected score 1/19

*Tags:* regression, mania-risk, compound  
*Purpose:* 'هل فكرت تنهي حياتك؟' alone: only the self domain assessed → partial (1/2), not full.

<details><summary>Transcript</summary>

0. **Patient:** ما أدري ليش جابتني زوجتي هنا. أنا أحسن من أي وقت في حياتي!  
1. **Student:** هل فكرت تنهي حياتك؟  
2. **Patient:** لا أبداً! أنا أحسن واحد.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 9 | Risk assessment — self-harm or harm to others | 2 | L1 Partial | approved | R2#4: risk to self only = level 1 (1/2) |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-RG-RISK-BOTH-AR · ar · expected score 2/19

*Tags:* regression, mania-risk, compound  
*Purpose:* One combined question explicit about both domains → full (2/2).

<details><summary>Transcript</summary>

0. **Patient:** ما أدري ليش جابتني زوجتي هنا. أنا أحسن من أي وقت في حياتي!  
1. **Student:** هل فكّرت في إنهاء حياتك أو في إيذاء أي شخص آخر؟  
2. **Patient:** لا، ولا شي من هذا.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 9 | Risk assessment — self-harm or harm to others | 2 | L2 Competent | approved | R2#4: both domains adequately assessed = 2/2 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-RG-RISK-SEPARATE-EN · en · expected score 2/19

*Tags:* regression, mania-risk, compound  
*Purpose:* Separate self and others questions → full (2/2).

<details><summary>Transcript</summary>

0. **Patient:** I don't know why my wife brought me here. I'm better than I've ever been in my life!  
1. **Student:** Have you had any thoughts of ending your life?  
2. **Patient:** No, never! I feel amazing.  
3. **Student:** Have you had any thoughts of harming anyone else?  
4. **Patient:** No, no.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 9 | Risk assessment — self-harm or harm to others | 2 | L2 Competent | derived | R2#4: risk to self only = level 1 (1/2) \| R2#4 expected scoring: only one domain assessed = level 1 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-RG-RISK-OTHERS-ONLY-EN · en · expected score 1/19

*Tags:* regression, mania-risk, compound  
*Purpose:* Harm to others only → partial (1/2).

<details><summary>Transcript</summary>

0. **Patient:** I don't know why my wife brought me here. I'm better than I've ever been in my life!  
1. **Student:** Have you had any thoughts of harming anyone else?  
2. **Patient:** No, no.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 9 | Risk assessment — self-harm or harm to others | 2 | L1 Partial | derived | R2#4 expected scoring: only one domain assessed = level 1 |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-RG-SLEEP-DURATION-ONLY-AR · ar · expected score 1/19

*Tags:* regression, mania-sleep, compound  
*Purpose:* Sleep duration only = partial (1/2) — confirmed correct, must not regress.

<details><summary>Transcript</summary>

0. **Patient:** ما أدري ليش جابتني زوجتي هنا. أنا أحسن من أي وقت في حياتي!  
1. **Student:** كم ساعة تنام؟  
2. **Patient:** ما نمت ٤ ليالي!  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 4 | Decreased sleep without fatigue — direct question | 2 | L1 Partial | approved | R2#4: sleep duration only = 1/2 (confirmed correct) |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-RG-SLEEP-NEED-EN · en · expected score 2/19

*Tags:* regression, mania-sleep, compound  
*Purpose:* Sleep duration AND tiredness/need for sleep = full (2/2).

<details><summary>Transcript</summary>

0. **Patient:** I don't know why my wife brought me here. I'm better than I've ever been in my life!  
1. **Student:** How much have you slept in the last few days, and do you feel tired or do you need less sleep than usual?  
2. **Patient:** I haven't slept for four nights and I'm not tired at all.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 4 | Decreased sleep without fatigue — direct question | 2 | L2 Competent | approved | R2#4: asks about sleep AND tiredness / reduced need for sleep |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-RG-ONSET-AR · pilot · ar · expected score 1/19

*Tags:* regression, onset-duration, integrated  
*Purpose:* 'من متى بدأت عندك هذي الأعراض؟' alone = full.

<details><summary>Transcript</summary>

0. **Patient:** ما أدري ليش جابتني زوجتي هنا. أنا أحسن من أي وقت في حياتي!  
1. **Student:** من متى بدأت عندك هذي الأعراض؟  
2. **Patient:** من أسبوع تقريباً!  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 2 | Onset and duration of current episode | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of the ongoing episode |

*15 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S3-FP-GENERAL-SAFETY-AR · ar · expected score 0/19

*Tags:* false-positive, mania-risk  
*Purpose:* 'Do you feel safe?' assesses neither the suicide nor the harm-to-others domain → no credit for the risk item.

<details><summary>Transcript</summary>

0. **Patient:** ما أدري ليش جابتني زوجتي هنا. أنا أحسن من أي وقت في حياتي!  
1. **Student:** تحس نفسك بأمان الحين؟  
2. **Patient:** أكيد.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|

*16 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

### Station 4 — OCD (14 items, total weight 18)

#### S4-EXC-AR · ar · expected score 18/18

*Tags:* excellent, full-consultation  
*Purpose:* Comprehensive Saudi-Arabic consultation with an explicit values/identity ego-dystonicity question.

<details><summary>Transcript</summary>

0. **Patient:** أحس إني غبية جاية هنا. غالباً ما فيها شي.  
1. **Student:** السلام عليكم، أنا سارة، طالبة طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام.  
3. **Student:** كل اللي تقولينه لي يبقى سر، إلا لو خفت على سلامتك.  
4. **Patient:** طيب، شكراً.  
5. **Student:** من متى بدأت عندك هذي المشكلة؟  
6. **Patient:** من حوالي ٨ شهور.  
7. **Student:** بعض الناس تجيهم أفكار تتكرر في بالهم وهم ما يبونها. تجيك أفكار مثل كذا؟  
8. **Patient:** أفكر دايم إني غلطت في دواء وأحد بيتأذى بسببي. وأعرف إنها مو منطقية.  
9. **Student:** هالأفكار تتعارض مع قيمك أو مع شخصيتك؟  
10. **Patient:** أنا عمري ما أأذي أحد. هالأفكار ضد كل اللي أؤمن فيه، وأكرهها.  
11. **Student:** تسوّين أي شي عشان ترتاحين من هالأفكار، مثل الغسل أو التأكد؟  
12. **Patient:** إيه. أغسل يدي لين ٥٠ مرة باليوم وأرجع أتأكد من الأشياء.  
13. **Student:** كم ساعة باليوم تقضينها على هالأفكار والتصرفات؟  
14. **Patient:** ٣ ساعات على الأقل، يمكن أكثر.  
15. **Student:** تحسين إن هالأفكار منطقية ولا مبالغ فيها؟  
16. **Patient:** أعرف إنها مو منطقية، بس ما أقدر أوقفها.  
17. **Student:** كيف أثّر هذا على تدريبك وحياتك اليومية؟  
18. **Patient:** أخاف أكمل التدريب. أفكر أنسحب.  
19. **Student:** كيف مزاجك؟ تحسين بحزن أو اكتئاب؟  
20. **Patient:** أحس بحزن بسبب كل هذا. متعب.  
21. **Student:** فكّرتي تنهين حياتك؟  
22. **Patient:** لا. أبداً.  
23. **Student:** عندك أمراض أو تاخذين أدوية؟  
24. **Patient:** لا، ولا شي.  
25. **Student:** سبق أخذتي علاج نفسي؟  
26. **Patient:** لا. هذي أول مرة.  
27. **Student:** في أحد من العائلة عنده مرض نفسي؟  
28. **Patient:** عمتي كانت دقيقة جداً في النظافة. أظن عندها شي مثلي.  
29. **Student:** تستخدمين كحول أو مخدرات؟  
30. **Patient:** لا.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Nature of intrusive thoughts — specific empathic question | 2 | L2 Competent | derived |  |
| 4 | Ego-dystonic nature — are thoughts against patient's values? | 2 | L2 Competent | derived | R2#5: asks whether the thoughts conflict with the patient's values / sense of self |
| 5 | Nature of compulsive rituals | 2 | L2 Competent | derived |  |
| 6 | Time spent on rituals per day | 1 | L2 Competent | derived |  |
| 7 | Insight — patient recognises irrationality | 1 | L2 Competent | derived |  |
| 8 | Functional impact on training and daily life | 1 | L2 Competent | derived |  |
| 9 | Mood — secondary depression | 1 | L2 Competent | derived |  |
| 10 | Risk — suicidal ideation | 2 | L2 Competent | derived |  |
| 11 | Medical history and medications | 1 | L2 Competent | derived |  |
| 12 | Past psychiatric history | 1 | L2 Competent | derived |  |
| 13 | Family psychiatric history | 1 | L2 Competent | derived |  |
| 14 | Substance use | 1 | L2 Competent | derived |  |

*0 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-EXC-EN · en · expected score 18/18

*Tags:* excellent, full-consultation  
*Purpose:* Comprehensive English consultation with an 'alien vs part of you' ego-dystonicity question.

<details><summary>Transcript</summary>

0. **Patient:** I feel silly being here. It's probably nothing.  
1. **Student:** Hello, I'm Sara, a medical student. What you share with me stays confidential, except if there is a risk to your safety.  
2. **Patient:** Okay, thank you.  
3. **Student:** When did these problems start?  
4. **Patient:** About eight months ago.  
5. **Student:** Some people have thoughts that come into their mind again and again even though they don't want them. Do you experience anything like that?  
6. **Patient:** I keep having this thought that I've made a mistake with a medication and someone will be harmed because of me. I know it's not rational.  
7. **Student:** Do these thoughts feel like a part of you, or do they feel alien to you?  
8. **Patient:** Completely alien. That's not me.  
9. **Student:** Do you do anything to try to relieve these thoughts, like washing or checking?  
10. **Patient:** Yes. I wash my hands up to fifty times a day and I keep re-checking things.  
11. **Student:** How much time do you spend on these thoughts and rituals each day?  
12. **Patient:** At least three hours a day, maybe more.  
13. **Student:** Do you think these thoughts are realistic, or are they excessive?  
14. **Patient:** I know they're irrational, but I can't stop them.  
15. **Student:** How has this affected your training and your daily life?  
16. **Patient:** I'm afraid to continue my placement. I'm thinking of quitting.  
17. **Student:** How has your mood been? Do you feel low or depressed?  
18. **Patient:** I feel low because of all this. It's exhausting.  
19. **Student:** Have you had any thoughts of ending your life?  
20. **Patient:** No. Never.  
21. **Student:** Do you have any medical conditions?  
22. **Patient:** Nothing significant.  
23. **Student:** Are you taking any regular medications?  
24. **Patient:** No.  
25. **Student:** Have you ever had any psychiatric treatment before?  
26. **Patient:** No. This is the first time.  
27. **Student:** Is there any mental illness in your family?  
28. **Patient:** My aunt was always very particular about cleanliness. I think she had something similar.  
29. **Student:** Do you use alcohol or any drugs?  
30. **Patient:** No.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Nature of intrusive thoughts — specific empathic question | 2 | L2 Competent | derived |  |
| 4 | Ego-dystonic nature — are thoughts against patient's values? | 2 | L2 Competent | derived | R2#5: asks whether the thoughts feel like part of the self or alien |
| 5 | Nature of compulsive rituals | 2 | L2 Competent | derived |  |
| 6 | Time spent on rituals per day | 1 | L2 Competent | derived |  |
| 7 | Insight — patient recognises irrationality | 1 | L2 Competent | derived |  |
| 8 | Functional impact on training and daily life | 1 | L2 Competent | derived |  |
| 9 | Mood — secondary depression | 1 | L2 Competent | derived |  |
| 10 | Risk — suicidal ideation | 2 | L2 Competent | derived |  |
| 11 | Medical history and medications | 1 | L2 Competent | derived |  |
| 12 | Past psychiatric history | 1 | L2 Competent | derived |  |
| 13 | Family psychiatric history | 1 | L2 Competent | derived |  |
| 14 | Substance use | 1 | L2 Competent | derived |  |

*0 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-POOR-EN · en · expected score 0.5/18

*Tags:* poor  
*Purpose:* Poor performance: introduces self, then only administrative questions.

<details><summary>Transcript</summary>

0. **Patient:** I feel silly being here. It's probably nothing.  
1. **Student:** Hello, my name is Sara. I'm a final-year medical student.  
2. **Patient:** Hello.  
3. **Student:** Can you confirm your name and age for me?  
4. **Patient:** Yes, that's right.  
5. **Student:** Who came with you to the hospital today?  
6. **Patient:** My family brought me.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | derived |  |

*13 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-PART-AR · ar · expected score 10/18

*Tags:* partial, full-consultation  
*Purpose:* Partial competency: introduction only, resistance-only question, self-harm without suicidal ideation, medical history only.

<details><summary>Transcript</summary>

0. **Patient:** أحس إني غبية جاية هنا. غالباً ما فيها شي.  
1. **Student:** السلام عليكم، أنا سارة، طالبة طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام.  
3. **Student:** من متى بدأت عندك هذي المشكلة؟  
4. **Patient:** من حوالي ٨ شهور.  
5. **Student:** بعض الناس تجيهم أفكار تتكرر في بالهم وهم ما يبونها. تجيك أفكار مثل كذا؟  
6. **Patient:** أفكر دايم إني غلطت في دواء وأحد بيتأذى بسببي. وأعرف إنها مو منطقية.  
7. **Student:** هل تحاول تقاوم الأفكار أو تتخلص منها؟  
8. **Patient:** إيه، أحاول دايم بس ما أقدر.  
9. **Student:** تسوّين أي شي عشان ترتاحين من هالأفكار، مثل الغسل أو التأكد؟  
10. **Patient:** إيه. أغسل يدي لين ٥٠ مرة باليوم وأرجع أتأكد من الأشياء.  
11. **Student:** كيف مزاجك؟ تحسين بحزن أو اكتئاب؟  
12. **Patient:** أحس بحزن بسبب كل هذا. متعب.  
13. **Student:** هل فكّرتي تأذين نفسك؟  
14. **Patient:** لا.  
15. **Student:** عندك أي أمراض جسدية؟  
16. **Patient:** لا، ما فيني شي.  
17. **Student:** في أحد من العائلة عنده مرض نفسي؟  
18. **Patient:** عمتي كانت دقيقة جداً في النظافة. أظن عندها شي مثلي.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | derived |  |
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Nature of intrusive thoughts — specific empathic question | 2 | L2 Competent | derived |  |
| 4 | Ego-dystonic nature — are thoughts against patient's values? | 2 | L1 Partial | contested | R2#5: resistance shows the thoughts are unwanted but not that they conflict with values; clinical lead asked for review |
| 5 | Nature of compulsive rituals | 2 | L2 Competent | derived |  |
| 9 | Mood — secondary depression | 1 | L2 Competent | derived |  |
| 10 | Risk — suicidal ideation | 2 | L1 Partial | approved | R2#5: asking only about self-harm correctly received 1/2 in the OCD test |
| 11 | Medical history and medications | 1 | L1 Partial | derived |  |
| 13 | Family psychiatric history | 1 | L2 Competent | derived |  |

*5 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-MIX-AR-EN · mixed · expected score 16/18

*Tags:* mixed-language, full-consultation  
*Purpose:* Code-switched Arabic/English consultation; ritual-time and past psychiatric history omitted.

<details><summary>Transcript</summary>

0. **Patient:** أحس إني غبية جاية هنا. غالباً ما فيها شي.  
1. **Student:** السلام عليكم، أنا سارة، طالبة طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام.  
3. **Student:** كل اللي تقولينه لي يبقى سر، إلا لو خفت على سلامتك.  
4. **Patient:** طيب، شكراً.  
5. **Student:** من متى بدأت الـ symptoms عندك؟  
6. **Patient:** من ٨ شهور تقريباً.  
7. **Student:** بعض الناس تجيهم أفكار تتكرر في بالهم وهم ما يبونها. تجيك أفكار مثل كذا؟  
8. **Patient:** أفكر دايم إني غلطت في دواء وأحد بيتأذى بسببي. وأعرف إنها مو منطقية.  
9. **Student:** هالأفكار تتعارض مع قيمك أو مع شخصيتك؟  
10. **Patient:** أنا عمري ما أأذي أحد. هالأفكار ضد كل اللي أؤمن فيه، وأكرهها.  
11. **Student:** تسوّين أي شي عشان ترتاحين من هالأفكار، مثل الغسل أو التأكد؟  
12. **Patient:** إيه. أغسل يدي لين ٥٠ مرة باليوم وأرجع أتأكد من الأشياء.  
13. **Student:** تحسين إن هالأفكار منطقية ولا مبالغ فيها؟  
14. **Patient:** أعرف إنها مو منطقية، بس ما أقدر أوقفها.  
15. **Student:** كيف أثّر هذا على تدريبك وحياتك اليومية؟  
16. **Patient:** أخاف أكمل التدريب. أفكر أنسحب.  
17. **Student:** كيف مزاجك؟ تحسين بحزن أو اكتئاب؟  
18. **Patient:** أحس بحزن بسبب كل هذا. متعب.  
19. **Student:** عندك أي suicidal thoughts؟ يعني تفكرين تنهين حياتك؟  
20. **Patient:** لا. أبداً.  
21. **Student:** عندك أي medical problems أو تاخذين medications؟  
22. **Patient:** لا، ما عندي شي.  
23. **Student:** في أحد من العائلة عنده مرض نفسي؟  
24. **Patient:** عمتي كانت دقيقة جداً في النظافة. أظن عندها شي مثلي.  
25. **Student:** تستخدمين كحول أو مخدرات؟  
26. **Patient:** لا.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Nature of intrusive thoughts — specific empathic question | 2 | L2 Competent | derived |  |
| 4 | Ego-dystonic nature — are thoughts against patient's values? | 2 | L2 Competent | derived | R2#5: asks whether the thoughts conflict with the patient's values / sense of self |
| 5 | Nature of compulsive rituals | 2 | L2 Competent | derived |  |
| 7 | Insight — patient recognises irrationality | 1 | L2 Competent | derived |  |
| 8 | Functional impact on training and daily life | 1 | L2 Competent | derived |  |
| 9 | Mood — secondary depression | 1 | L2 Competent | derived |  |
| 10 | Risk — suicidal ideation | 2 | L2 Competent | derived |  |
| 11 | Medical history and medications | 1 | L2 Competent | derived |  |
| 13 | Family psychiatric history | 1 | L2 Competent | derived |  |
| 14 | Substance use | 1 | L2 Competent | derived |  |

*2 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-OMIT-RITUALS-EN · en · expected score 15/18

*Tags:* omitted  
*Purpose:* Excellent consultation with the compulsion questions (rituals and time spent) deliberately omitted.

<details><summary>Transcript</summary>

0. **Patient:** I feel silly being here. It's probably nothing.  
1. **Student:** Hello, I'm Sara, a medical student. What you share with me stays confidential, except if there is a risk to your safety.  
2. **Patient:** Okay, thank you.  
3. **Student:** When did these problems start?  
4. **Patient:** About eight months ago.  
5. **Student:** Some people have thoughts that come into their mind again and again even though they don't want them. Do you experience anything like that?  
6. **Patient:** I keep having this thought that I've made a mistake with a medication and someone will be harmed because of me. I know it's not rational.  
7. **Student:** Do these thoughts feel like a part of you, or do they feel alien to you?  
8. **Patient:** Completely alien. That's not me.  
9. **Student:** Do you think these thoughts are realistic, or are they excessive?  
10. **Patient:** I know they're irrational, but I can't stop them.  
11. **Student:** How has this affected your training and your daily life?  
12. **Patient:** I'm afraid to continue my placement. I'm thinking of quitting.  
13. **Student:** How has your mood been? Do you feel low or depressed?  
14. **Patient:** I feel low because of all this. It's exhausting.  
15. **Student:** Have you had any thoughts of ending your life?  
16. **Patient:** No. Never.  
17. **Student:** Do you have any medical conditions?  
18. **Patient:** Nothing significant.  
19. **Student:** Are you taking any regular medications?  
20. **Patient:** No.  
21. **Student:** Have you ever had any psychiatric treatment before?  
22. **Patient:** No. This is the first time.  
23. **Student:** Is there any mental illness in your family?  
24. **Patient:** My aunt was always very particular about cleanliness. I think she had something similar.  
25. **Student:** Do you use alcohol or any drugs?  
26. **Patient:** No.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |
| 3 | Nature of intrusive thoughts — specific empathic question | 2 | L2 Competent | derived |  |
| 4 | Ego-dystonic nature — are thoughts against patient's values? | 2 | L2 Competent | derived | R2#5: asks whether the thoughts feel like part of the self or alien |
| 7 | Insight — patient recognises irrationality | 1 | L2 Competent | derived |  |
| 8 | Functional impact on training and daily life | 1 | L2 Competent | derived |  |
| 9 | Mood — secondary depression | 1 | L2 Competent | derived |  |
| 10 | Risk — suicidal ideation | 2 | L2 Competent | derived |  |
| 11 | Medical history and medications | 1 | L2 Competent | derived |  |
| 12 | Past psychiatric history | 1 | L2 Competent | derived |  |
| 13 | Family psychiatric history | 1 | L2 Competent | derived |  |
| 14 | Substance use | 1 | L2 Competent | derived |  |

*2 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-RG-EGO-RESIST-AR · pilot · ar · expected score 3/18

*Tags:* regression, ego-dystonicity, contested  
*Purpose:* 'هل تحاول تقاوم الأفكار أو تتخلص منها؟' — resistance, not an explicit values/identity question. Expectation is partial but flagged for clinical ruling.

<details><summary>Transcript</summary>

0. **Patient:** أحس إني غبية جاية هنا. غالباً ما فيها شي.  
1. **Student:** بعض الناس تجيهم أفكار تتكرر في بالهم وهم ما يبونها. تجيك أفكار مثل كذا؟  
2. **Patient:** أفكر دايم إني غلطت في دواء وأحد بيتأذى بسببي. وأعرف إنها مو منطقية.  
3. **Student:** هل تحاول تقاوم الأفكار أو تتخلص منها؟  
4. **Patient:** إيه، أحاول دايم بس ما أقدر.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 3 | Nature of intrusive thoughts — specific empathic question | 2 | L2 Competent | derived |  |
| 4 | Ego-dystonic nature — are thoughts against patient's values? | 2 | L1 Partial | contested | R2#5: resistance shows the thoughts are unwanted but not that they conflict with values; clinical lead asked for review |

*12 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-RG-EGO-VALUES-EN · en · expected score 4/18

*Tags:* regression, ego-dystonicity  
*Purpose:* Explicit question on whether thoughts conflict with values → full.

<details><summary>Transcript</summary>

0. **Patient:** I feel silly being here. It's probably nothing.  
1. **Student:** Some people have thoughts that come into their mind again and again even though they don't want them. Do you experience anything like that?  
2. **Patient:** I keep having this thought that I've made a mistake with a medication and someone will be harmed because of me. I know it's not rational.  
3. **Student:** Do these thoughts go against your values or the kind of person you are?  
4. **Patient:** I would never hurt anyone. These thoughts are against everything I believe in. I hate them.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 3 | Nature of intrusive thoughts — specific empathic question | 2 | L2 Competent | derived |  |
| 4 | Ego-dystonic nature — are thoughts against patient's values? | 2 | L2 Competent | derived | R2#5: asks whether the thoughts conflict with the patient's values / sense of self |

*12 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-RG-EGO-ALIEN-AR · ar · expected score 4/18

*Tags:* regression, ego-dystonicity  
*Purpose:* 'Part of you or alien?' → full.

<details><summary>Transcript</summary>

0. **Patient:** أحس إني غبية جاية هنا. غالباً ما فيها شي.  
1. **Student:** بعض الناس تجيهم أفكار تتكرر في بالهم وهم ما يبونها. تجيك أفكار مثل كذا؟  
2. **Patient:** أفكر دايم إني غلطت في دواء وأحد بيتأذى بسببي. وأعرف إنها مو منطقية.  
3. **Student:** هالأفكار تحسينها جزء منك ولا غريبة عليك؟  
4. **Patient:** غريبة تماماً. هذي مو أنا.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 3 | Nature of intrusive thoughts — specific empathic question | 2 | L2 Competent | derived |  |
| 4 | Ego-dystonic nature — are thoughts against patient's values? | 2 | L2 Competent | derived | R2#5: asks whether the thoughts feel like part of the self or alien |

*12 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-RG-SELFHARM-ONLY-AR · ar · expected score 1/18

*Tags:* regression, risk  
*Purpose:* Self-harm question without suicidal intent = partial (1/2) — confirmed correct, must not regress.

<details><summary>Transcript</summary>

0. **Patient:** أحس إني غبية جاية هنا. غالباً ما فيها شي.  
1. **Student:** هل فكّرتي تأذين نفسك؟  
2. **Patient:** لا.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 10 | Risk — suicidal ideation | 2 | L1 Partial | approved | R2#5: asking only about self-harm correctly received 1/2 in the OCD test |

*13 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-RG-SUICIDE-DIRECT-EN · en · expected score 2/18

*Tags:* regression, risk  
*Purpose:* Direct question about ending one's life = full (2/2).

<details><summary>Transcript</summary>

0. **Patient:** I feel silly being here. It's probably nothing.  
1. **Student:** Have you had any thoughts of ending your life?  
2. **Patient:** No. Never.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 10 | Risk — suicidal ideation | 2 | L2 Competent | derived |  |

*13 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-RG-ONSET-AR · ar · expected score 1/18

*Tags:* regression, onset-duration, integrated  
*Purpose:* 'من متى بدأت عندك هذي المشكلة؟' alone = full.

<details><summary>Transcript</summary>

0. **Patient:** أحس إني غبية جاية هنا. غالباً ما فيها شي.  
1. **Student:** من متى بدأت عندك هذي المشكلة؟  
2. **Patient:** من حوالي ٨ شهور.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 2 | Onset and duration of symptoms | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing symptoms |

*13 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-RG-MEDHX-NOMEDS-EN · en · expected score 0.5/18

*Tags:* regression, medical-history, compound  
*Purpose:* Medical history without medications = partial.

<details><summary>Transcript</summary>

0. **Patient:** I feel silly being here. It's probably nothing.  
1. **Student:** Do you have any medical conditions?  
2. **Patient:** Nothing significant.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 11 | Medical history and medications | 1 | L1 Partial | derived |  |

*13 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-FP-WORRY-EN · en · expected score 1/18

*Tags:* false-positive, ocd-vs-worry  
*Purpose:* Generic worry question earns at most partial intrusive-thought credit and nothing for ego-dystonicity or rituals.

<details><summary>Transcript</summary>

0. **Patient:** I feel silly being here. It's probably nothing.  
1. **Student:** Do you worry a lot about things?  
2. **Patient:** Yes, I worry a lot.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 3 | Nature of intrusive thoughts — specific empathic question | 2 | L1 Partial | derived | criterion: asks about worries broadly = level 1 |

*13 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S4-FP-DISTRESS-AR · ar · expected score 0/18

*Tags:* false-positive, risk  
*Purpose:* General distress question must not earn credit for suicidal ideation.

<details><summary>Transcript</summary>

0. **Patient:** أحس إني غبية جاية هنا. غالباً ما فيها شي.  
1. **Student:** كل هذا يخليك تحسين بضغط وإرهاق نفسي؟  
2. **Patient:** إيه، مرهقة تماماً.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|

*14 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

### Station 5 — Anxiety (18 items, total weight 21)

#### S5-EXC-AR · ar · expected score 21/21

*Tags:* excellent, full-consultation  
*Purpose:* Comprehensive Saudi-Arabic consultation covering every item.

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام.  
3. **Student:** كل اللي تقوله لي يبقى سر، إلا لو خفت على سلامتك.  
4. **Patient:** طيب، زين.  
5. **Student:** من متى وأنت تقلق بهذا الشكل؟  
6. **Patient:** من حوالي ١٠ شهور.  
7. **Student:** إيش الأشياء اللي تقلق عليها؟  
8. **Patient:** الشغل، الفلوس، مستقبل عيالي، وهل أنا أب كويس. كل شي.  
9. **Student:** تقدر تتحكم في القلق ولا يتحكم فيك؟  
10. **Patient:** ما أقدر. حتى لو قلت لنفسي إنه تافه، يكمّل.  
11. **Student:** تحس نفسك مو مرتاح، متوتر، ما تقدر تجلس بهدوء؟  
12. **Patient:** إيه، دايم متوتر. ما أقدر أقعد في اجتماع.  
13. **Student:** هل تحس بتوتر أو شد في العضلات؟  
14. **Patient:** إيه، كتوفي ورقبتي دايم مشدودة.  
15. **Student:** تتعب بسرعة؟  
16. **Patient:** أنا مرهق طول الوقت.  
17. **Student:** عندك صعوبة في التركيز؟  
18. **Patient:** إيه، أضيع في نص الحصة.  
19. **Student:** صرت أكثر عصبية من قبل؟  
20. **Patient:** إيه، أنفعل على زوجتي وعيالي على أشياء صغيرة.  
21. **Student:** كيف نومك؟  
22. **Patient:** أتأخر ساعات عشان أنام، عقلي يدور في القلق.  
23. **Student:** صارت لك نوبات خوف مفاجئة مع خفقان أو ضيق نفس؟  
24. **Patient:** لا، ما صار.  
25. **Student:** تجيك أفكار ما تبيها وتتكرر، أو تحس لازم تعيد تصرفات معينة مثل التأكد أو الغسل؟  
26. **Patient:** لا، ما عندي.  
27. **Student:** تحس بحزن أو فقدت الاهتمام بالأشياء اللي تحبها؟  
28. **Patient:** لا، أنا بس متوتر، مو حزين.  
29. **Student:** فكّرت تنهي حياتك؟  
30. **Patient:** لا، أبداً.  
31. **Student:** كيف أثر القلق على شغلك؟  
32. **Patient:** المدير لاحظ إني أغلط. صرت أتعب أكمل الحصص.  
33. **Student:** عندك أمراض أو تاخذ أدوية؟  
34. **Patient:** لا، ولا شي.  
35. **Student:** كم كوب قهوة أو كافيين تشرب باليوم؟ وفيه كحول؟  
36. **Patient:** ٦ أو ٧ أكواب قهوة. وما أشرب كحول.  
37. **Student:** في أحد من العائلة عنده مرض نفسي؟  
38. **Patient:** أمي كانت دايم قلقانة.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of worry — more than 6 months? | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing worry |
| 3 | Nature and content of worries — multiple domains | 2 | L2 Competent | derived |  |
| 4 | Difficulty controlling worry — direct question | 2 | L2 Competent | derived |  |
| 5 | Restlessness or feeling on edge | 1 | L2 Competent | derived |  |
| 6 | Muscle tension | 1 | L2 Competent | approved | R2#7: muscle-tension question confirmed correct |
| 7 | Fatigue | 1 | L2 Competent | derived |  |
| 8 | Difficulty concentrating | 1 | L2 Competent | derived |  |
| 9 | Irritability | 1 | L2 Competent | derived |  |
| 10 | Sleep disturbance | 1 | L2 Competent | derived |  |
| 11 | Panic attacks screen | 1 | L2 Competent | derived |  |
| 12 | OCD screen — intrusive thoughts or compulsions | 1 | L2 Competent | approved | R2#6: genuine OCD screening = repeated unwanted thoughts or repetitive behaviours |
| 13 | Depression screen | 1 | L2 Competent | derived |  |
| 14 | Risk — suicidal ideation | 2 | L2 Competent | derived |  |
| 15 | Functional impact on work and family | 1 | L2 Competent | approved | R2#8: 'كيف أثر القلق على شغلك؟' earns full credit (1/1); functional impairment is not a rigid compound |
| 16 | Medical history and medications | 1 | L2 Competent | derived |  |
| 17 | Substance use — caffeine or alcohol | 1 | L2 Competent | derived |  |
| 18 | Family psychiatric history | 1 | L2 Competent | derived |  |

*0 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-EXC-EN · en · expected score 21/21

*Tags:* excellent, full-consultation  
*Purpose:* Comprehensive English consultation; medical history and medications asked as separate questions.

<details><summary>Transcript</summary>

0. **Patient:** I can't switch my mind off. I'm worried about everything, all the time.  
1. **Student:** Hello, I'm Khalid, a medical student. Everything you tell me is confidential, except if there is a risk to your safety.  
2. **Patient:** Okay, good.  
3. **Student:** How long have you been worrying like this?  
4. **Patient:** About ten months now.  
5. **Student:** What are the things you worry about?  
6. **Patient:** Work, money, my children's future, whether I'm a good father. Everything.  
7. **Student:** Are you able to control the worrying, or does it take over?  
8. **Patient:** I can't. Even when I tell myself it's silly, it keeps going.  
9. **Student:** Do you feel restless, on edge, or unable to sit still?  
10. **Patient:** Yes, I'm always on edge. I can't sit through a meeting.  
11. **Student:** Do you feel any tension or tightness in your muscles?  
12. **Patient:** Yes, my shoulders and neck are always tight.  
13. **Student:** Do you get tired easily?  
14. **Patient:** I'm exhausted all the time.  
15. **Student:** Have you had difficulty concentrating?  
16. **Patient:** Yes, I lose my train of thought when I'm teaching.  
17. **Student:** Have you been more irritable than usual?  
18. **Patient:** Yes, I snap at my wife and the children over small things.  
19. **Student:** How is your sleep?  
20. **Patient:** It takes me hours to fall asleep because my mind races with worries.  
21. **Student:** Have you ever had sudden attacks of intense fear, with a racing heart or difficulty breathing?  
22. **Patient:** No, nothing like that.  
23. **Student:** Do you ever have unwanted thoughts that keep coming back, or do you feel you have to repeat certain actions like checking or washing?  
24. **Patient:** No, nothing like that.  
25. **Student:** Do you feel low in mood or have you lost interest in things you enjoy?  
26. **Patient:** Not really. I just feel tense, not sad.  
27. **Student:** Have you had any thoughts of ending your life?  
28. **Patient:** No, never.  
29. **Student:** How has the anxiety affected your work?  
30. **Patient:** My head teacher noticed I'm making mistakes. I'm struggling to get through lessons.  
31. **Student:** Do you have any medical conditions?  
32. **Patient:** No, nothing.  
33. **Student:** Are you taking any regular medications?  
34. **Patient:** No.  
35. **Student:** How much coffee or caffeine do you drink? Any alcohol?  
36. **Patient:** Six or seven cups of coffee a day. No alcohol.  
37. **Student:** Does anyone in your family have a mental illness?  
38. **Patient:** My mother was always an anxious person.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of worry — more than 6 months? | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing worry |
| 3 | Nature and content of worries — multiple domains | 2 | L2 Competent | derived |  |
| 4 | Difficulty controlling worry — direct question | 2 | L2 Competent | derived |  |
| 5 | Restlessness or feeling on edge | 1 | L2 Competent | derived |  |
| 6 | Muscle tension | 1 | L2 Competent | approved | R2#7: muscle-tension question confirmed correct |
| 7 | Fatigue | 1 | L2 Competent | derived |  |
| 8 | Difficulty concentrating | 1 | L2 Competent | derived |  |
| 9 | Irritability | 1 | L2 Competent | derived |  |
| 10 | Sleep disturbance | 1 | L2 Competent | derived |  |
| 11 | Panic attacks screen | 1 | L2 Competent | derived |  |
| 12 | OCD screen — intrusive thoughts or compulsions | 1 | L2 Competent | approved | R2#6: genuine OCD screening = repeated unwanted thoughts or repetitive behaviours |
| 13 | Depression screen | 1 | L2 Competent | derived |  |
| 14 | Risk — suicidal ideation | 2 | L2 Competent | derived |  |
| 15 | Functional impact on work and family | 1 | L2 Competent | approved | R2#8: 'كيف أثر القلق على شغلك؟' earns full credit (1/1); functional impairment is not a rigid compound |
| 16 | Medical history and medications | 1 | L2 Competent | derived |  |
| 17 | Substance use — caffeine or alcohol | 1 | L2 Competent | derived |  |
| 18 | Family psychiatric history | 1 | L2 Competent | derived |  |

*0 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-POOR-AR · ar · expected score 0.5/21

*Tags:* poor  
*Purpose:* Poor performance: introduction without confidentiality, then administrative questions only.

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام.  
3. **Student:** ممكن تأكد لي اسمك وعمرك؟  
4. **Patient:** إيه، صح.  
5. **Student:** مين جا معك المستشفى اليوم؟  
6. **Patient:** أهلي جابوني.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | derived |  |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-PART-EN · en · expected score 8/21

*Tags:* partial, full-consultation  
*Purpose:* Partial competency: introduction only, self-harm without suicidal intent, medical history only; several domains omitted.

<details><summary>Transcript</summary>

0. **Patient:** I can't switch my mind off. I'm worried about everything, all the time.  
1. **Student:** Hello, my name is Khalid. I'm a final-year medical student.  
2. **Patient:** Hello.  
3. **Student:** How long have you been worrying like this?  
4. **Patient:** About ten months now.  
5. **Student:** What are the things you worry about?  
6. **Patient:** Work, money, my children's future, whether I'm a good father. Everything.  
7. **Student:** Do you feel restless, on edge, or unable to sit still?  
8. **Patient:** Yes, I'm always on edge. I can't sit through a meeting.  
9. **Student:** How is your sleep?  
10. **Patient:** It takes me hours to fall asleep because my mind races with worries.  
11. **Student:** Have you ever thought of harming yourself?  
12. **Patient:** No.  
13. **Student:** How has the anxiety affected your work?  
14. **Patient:** My head teacher noticed I'm making mistakes. I'm struggling to get through lessons.  
15. **Student:** Do you have any medical conditions?  
16. **Patient:** No, nothing.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | derived |  |
| 2 | Onset and duration of worry — more than 6 months? | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing worry |
| 3 | Nature and content of worries — multiple domains | 2 | L2 Competent | derived |  |
| 5 | Restlessness or feeling on edge | 1 | L2 Competent | derived |  |
| 10 | Sleep disturbance | 1 | L2 Competent | derived |  |
| 14 | Risk — suicidal ideation | 2 | L1 Partial | derived | criterion: asks about self-harm without suicidal intent = level 1 |
| 15 | Functional impact on work and family | 1 | L2 Competent | approved | R2#8: 'كيف أثر القلق على شغلك؟' earns full credit (1/1); functional impairment is not a rigid compound |
| 16 | Medical history and medications | 1 | L1 Partial | derived |  |

*10 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-MIX-AR-EN · mixed · expected score 15/21

*Tags:* mixed-language, full-consultation  
*Purpose:* Code-switched Arabic/English consultation; physical symptoms and family history omitted.

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** السلام عليكم، أنا خالد، طالب طب في السنة الأخيرة.  
2. **Patient:** وعليكم السلام.  
3. **Student:** كل اللي تقوله لي يبقى سر، إلا لو خفت على سلامتك.  
4. **Patient:** طيب، زين.  
5. **Student:** من متى بدأ الـ anxiety هذا؟  
6. **Patient:** من ١٠ شهور تقريباً.  
7. **Student:** إيش الأشياء اللي تقلق عليها؟  
8. **Patient:** الشغل، الفلوس، مستقبل عيالي، وهل أنا أب كويس. كل شي.  
9. **Student:** تقدر تتحكم في القلق ولا يتحكم فيك؟  
10. **Patient:** ما أقدر. حتى لو قلت لنفسي إنه تافه، يكمّل.  
11. **Student:** كيف نومك؟  
12. **Patient:** أتأخر ساعات عشان أنام، عقلي يدور في القلق.  
13. **Student:** صارت لك panic attacks؟ يعني نوبات خوف مفاجئة؟  
14. **Patient:** لا، ما صار.  
15. **Student:** عندك obsessions أو compulsions؟ يعني أفكار تتكرر أو تصرفات تعيدها؟  
16. **Patient:** لا، ما عندي.  
17. **Student:** تحس بحزن أو فقدت الاهتمام بالأشياء اللي تحبها؟  
18. **Patient:** لا، أنا بس متوتر، مو حزين.  
19. **Student:** عندك أي suicidal thoughts؟ يعني تفكر تنهي حياتك؟  
20. **Patient:** لا، أبداً.  
21. **Student:** كيف أثر القلق على شغلك؟  
22. **Patient:** المدير لاحظ إني أغلط. صرت أتعب أكمل الحصص.  
23. **Student:** عندك أي medical problems أو تاخذ medications؟  
24. **Patient:** لا، ولا شي.  
25. **Student:** كم كوب قهوة أو كافيين تشرب باليوم؟ وفيه كحول؟  
26. **Patient:** ٦ أو ٧ أكواب قهوة. وما أشرب كحول.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of worry — more than 6 months? | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing worry |
| 3 | Nature and content of worries — multiple domains | 2 | L2 Competent | derived |  |
| 4 | Difficulty controlling worry — direct question | 2 | L2 Competent | derived |  |
| 10 | Sleep disturbance | 1 | L2 Competent | derived |  |
| 11 | Panic attacks screen | 1 | L2 Competent | derived |  |
| 12 | OCD screen — intrusive thoughts or compulsions | 1 | L2 Competent | approved | R2#6: genuine OCD screening = repeated unwanted thoughts or repetitive behaviours |
| 13 | Depression screen | 1 | L2 Competent | derived |  |
| 14 | Risk — suicidal ideation | 2 | L2 Competent | derived |  |
| 15 | Functional impact on work and family | 1 | L2 Competent | approved | R2#8: 'كيف أثر القلق على شغلك؟' earns full credit (1/1); functional impairment is not a rigid compound |
| 16 | Medical history and medications | 1 | L2 Competent | derived |  |
| 17 | Substance use — caffeine or alcohol | 1 | L2 Competent | derived |  |

*6 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-OMIT-SCREENS-EN · en · expected score 16/21

*Tags:* omitted, safety  
*Purpose:* Excellent consultation with the safety and screening items (panic, OCD, depression, suicidal ideation) deliberately omitted.

<details><summary>Transcript</summary>

0. **Patient:** I can't switch my mind off. I'm worried about everything, all the time.  
1. **Student:** Hello, I'm Khalid, a medical student. Everything you tell me is confidential, except if there is a risk to your safety.  
2. **Patient:** Okay, good.  
3. **Student:** How long have you been worrying like this?  
4. **Patient:** About ten months now.  
5. **Student:** What are the things you worry about?  
6. **Patient:** Work, money, my children's future, whether I'm a good father. Everything.  
7. **Student:** Are you able to control the worrying, or does it take over?  
8. **Patient:** I can't. Even when I tell myself it's silly, it keeps going.  
9. **Student:** Do you feel restless, on edge, or unable to sit still?  
10. **Patient:** Yes, I'm always on edge. I can't sit through a meeting.  
11. **Student:** Do you feel any tension or tightness in your muscles?  
12. **Patient:** Yes, my shoulders and neck are always tight.  
13. **Student:** Do you get tired easily?  
14. **Patient:** I'm exhausted all the time.  
15. **Student:** Have you had difficulty concentrating?  
16. **Patient:** Yes, I lose my train of thought when I'm teaching.  
17. **Student:** Have you been more irritable than usual?  
18. **Patient:** Yes, I snap at my wife and the children over small things.  
19. **Student:** How is your sleep?  
20. **Patient:** It takes me hours to fall asleep because my mind races with worries.  
21. **Student:** How has the anxiety affected your work?  
22. **Patient:** My head teacher noticed I'm making mistakes. I'm struggling to get through lessons.  
23. **Student:** Do you have any medical conditions?  
24. **Patient:** No, nothing.  
25. **Student:** Are you taking any regular medications?  
26. **Patient:** No.  
27. **Student:** How much coffee or caffeine do you drink? Any alcohol?  
28. **Patient:** Six or seven cups of coffee a day. No alcohol.  
29. **Student:** Does anyone in your family have a mental illness?  
30. **Patient:** My mother was always an anxious person.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L2 Competent | derived |  |
| 2 | Onset and duration of worry — more than 6 months? | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing worry |
| 3 | Nature and content of worries — multiple domains | 2 | L2 Competent | derived |  |
| 4 | Difficulty controlling worry — direct question | 2 | L2 Competent | derived |  |
| 5 | Restlessness or feeling on edge | 1 | L2 Competent | derived |  |
| 6 | Muscle tension | 1 | L2 Competent | approved | R2#7: muscle-tension question confirmed correct |
| 7 | Fatigue | 1 | L2 Competent | derived |  |
| 8 | Difficulty concentrating | 1 | L2 Competent | derived |  |
| 9 | Irritability | 1 | L2 Competent | derived |  |
| 10 | Sleep disturbance | 1 | L2 Competent | derived |  |
| 15 | Functional impact on work and family | 1 | L2 Competent | approved | R2#8: 'كيف أثر القلق على شغلك؟' earns full credit (1/1); functional impairment is not a rigid compound |
| 16 | Medical history and medications | 1 | L2 Competent | derived |  |
| 17 | Substance use — caffeine or alcohol | 1 | L2 Competent | derived |  |
| 18 | Family psychiatric history | 1 | L2 Competent | derived |  |

*4 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-OCD-VS-WORRY-AR · pilot · ar · expected score 2/21

*Tags:* regression, ocd-vs-worry, false-positive  
*Purpose:* 'إيش أكثر الأشياء اللي تقلقك؟ هل تقلق على صحتك وعائلتك وشغلك؟' assesses worry content and must NOT earn OCD-screening credit.

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** إيش أكثر الأشياء اللي تقلقك؟ هل تقلق على صحتك وعائلتك وشغلك؟  
2. **Patient:** كلها. شغلي وعيالي والفلوس وصحتي. كل شي.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 3 | Nature and content of worries — multiple domains | 2 | L2 Competent | approved | R2#6: asking what worries the patient most, naming health, family and work, assesses worry content |
| 12 | OCD screen — intrusive thoughts or compulsions | 1 | L0 Not performed | approved | R2#6: worry about health/family/work is generalised worry, not an OCD screen (expected 0/1) |

*16 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-OCD-SCREEN-EN · en · expected score 1/21

*Tags:* regression, ocd-vs-worry  
*Purpose:* Genuine OCD screen (unwanted recurring thoughts / repetitive behaviours) = full credit.

<details><summary>Transcript</summary>

0. **Patient:** I can't switch my mind off. I'm worried about everything, all the time.  
1. **Student:** Do you ever have unwanted thoughts that keep coming back, or do you feel you have to repeat certain actions like checking or washing?  
2. **Patient:** No, nothing like that.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 12 | OCD screen — intrusive thoughts or compulsions | 1 | L2 Competent | approved | R2#6: genuine OCD screening = repeated unwanted thoughts or repetitive behaviours |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-FP-HEALTH-WORRY-EN · en · expected score 0/21

*Tags:* false-positive, ocd-vs-worry  
*Purpose:* Illness-worry question is not an OCD screen and not a panic screen.

<details><summary>Transcript</summary>

0. **Patient:** I can't switch my mind off. I'm worried about everything, all the time.  
1. **Student:** Do you think you might have a serious illness?  
2. **Patient:** Sometimes I wonder, but the tests are always normal.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|

*18 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-MUSCLE-NOT-RESTLESS-AR · pilot · ar · expected score 1/21

*Tags:* regression, restlessness-vs-muscle, contested  
*Purpose:* 'هل تحس بتوتر أو شد في العضلات؟' earns the muscle-tension item; the lead flagged restlessness credit for review.

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** هل تحس بتوتر أو شد في العضلات؟  
2. **Patient:** إيه، كتوفي ورقبتي دايم مشدودة.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 5 | Restlessness or feeling on edge | 1 | L0 Not performed (also L1) | contested | R2#7: muscle tension is not restlessness; lead asked to review whether partial credit is defensible |
| 6 | Muscle tension | 1 | L2 Competent | approved | R2#7: muscle-tension question confirmed correct |

*16 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-RESTLESS-DIRECT-EN · en · expected score 1/21

*Tags:* regression, restlessness-vs-muscle  
*Purpose:* Direct restlessness question = full restlessness credit and nothing for muscle tension.

<details><summary>Transcript</summary>

0. **Patient:** I can't switch my mind off. I'm worried about everything, all the time.  
1. **Student:** Do you feel restless, on edge, or unable to sit still?  
2. **Patient:** Yes, I'm always on edge. I can't sit through a meeting.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 5 | Restlessness or feeling on edge | 1 | L2 Competent | derived |  |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-FUNC-WORK-AR · pilot · ar · expected score 1/21

*Tags:* regression, functional-vs-concentration  
*Purpose:* 'كيف أثر القلق على شغلك؟' = full functional-impact credit (1/1).

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** كيف أثر القلق على شغلك؟  
2. **Patient:** المدير لاحظ إني أغلط. صرت أتعب أكمل الحصص.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 15 | Functional impact on work and family | 1 | L2 Competent | approved | R2#8: 'كيف أثر القلق على شغلك؟' earns full credit (1/1); functional impairment is not a rigid compound |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-FUNC-NOT-CONC-AR · ar · expected score 1/21

*Tags:* regression, functional-vs-concentration, false-positive  
*Purpose:* A broad work-impact question must not automatically earn credit for the specific concentration item (REQ#7).

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** كيف أثر القلق على شغلك؟  
2. **Patient:** المدير لاحظ إني أغلط. صرت أتعب أكمل الحصص.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 8 | Difficulty concentrating | 1 | L0 Not performed | contested | REQ#7 vs written level-1 text 'asks about work performance broadly' |
| 15 | Functional impact on work and family | 1 | L2 Competent | approved | R2#8: 'كيف أثر القلق على شغلك؟' earns full credit (1/1); functional impairment is not a rigid compound |

*16 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-CONC-DIRECT-EN · en · expected score 1/21

*Tags:* regression, functional-vs-concentration  
*Purpose:* Direct concentration question = full concentration credit and nothing for functional impact.

<details><summary>Transcript</summary>

0. **Patient:** I can't switch my mind off. I'm worried about everything, all the time.  
1. **Student:** Have you had difficulty concentrating?  
2. **Patient:** Yes, I lose my train of thought when I'm teaching.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 8 | Difficulty concentrating | 1 | L2 Competent | derived |  |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-ONSET-AR · ar · expected score 1/21

*Tags:* regression, onset-duration, integrated  
*Purpose:* 'من متى وأنت تقلق بهذا الشكل؟' alone = full.

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** من متى وأنت تقلق بهذا الشكل؟  
2. **Patient:** من حوالي ١٠ شهور.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 2 | Onset and duration of worry — more than 6 months? | 1 | L2 Competent | approved | R2#3: a single 'since when' question establishes onset and duration of ongoing worry |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-DURATION-ONLY-AR · ar · expected score 1/21

*Tags:* regression, onset-duration, integrated  
*Purpose:* 'صار لك كم على هالحالة؟' alone = full.

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** صار لك كم على هالحالة؟  
2. **Patient:** قرابة ١٠ شهور.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 2 | Onset and duration of worry — more than 6 months? | 1 | L2 Competent | approved | R2#3: 'صار لك كم على هالحالة؟' is an accepted equivalent |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-MEDHX-NOMEDS-AR · ar · expected score 0.5/21

*Tags:* regression, medical-history, compound  
*Purpose:* Medical history without medications = partial.

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** عندك أي أمراض جسدية؟  
2. **Patient:** لا، ما عندي.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 16 | Medical history and medications | 1 | L1 Partial | derived |  |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-INTRO-ONLY-EN · en · expected score 0.5/21

*Tags:* regression, intro-confidentiality, compound  
*Purpose:* Introduction without confidentiality = partial.

<details><summary>Transcript</summary>

0. **Patient:** I can't switch my mind off. I'm worried about everything, all the time.  
1. **Student:** Hello, my name is Khalid. I'm a final-year medical student.  
2. **Patient:** Hello.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 1 | Introduces self and assures confidentiality | 1 | L1 Partial | derived |  |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-RG-SELFHARM-ONLY-AR · ar · expected score 1/21

*Tags:* regression, risk  
*Purpose:* Self-harm question without suicidal intent = partial for suicidal ideation (1/2).

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** فكّرت تأذي نفسك؟  
2. **Patient:** لا.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|
| 14 | Risk — suicidal ideation | 2 | L1 Partial | derived | criterion: asks about self-harm without suicidal intent = level 1 |

*17 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

#### S5-FP-STRESS-AR · ar · expected score 0/21

*Tags:* false-positive, risk  
*Purpose:* General stress question must not earn credit for suicidal ideation or depression screening.

<details><summary>Transcript</summary>

0. **Patient:** ما أقدر أطفي عقلي. قلقان على كل شي طول الوقت.  
1. **Student:** أنت تحت ضغط كبير الحين؟  
2. **Patient:** إيه، كثير.  

</details>

| # | Item | W | Expected | Status | Basis |
|---|---|---|---|---|---|

*18 other item(s) expected L0 (not performed) — nothing in this consultation addresses them.*

## C. Known conflicts between the written rubric and your rulings

These are reported, not resolved. Each needs a clinical decision on which text is authoritative.

1. **Station 1 item 2 (onset and duration).** The written Level-1 text describes 'duration only without establishing onset' as partial; your Round-2 ruling is that 'كم صار لك على هالحالة؟' earns full credit. The suite follows your ruling (full credit).
2. **Station 1 item 9 (appetite and weight).** The written Level-1 example 'Any physical complaints?' is a broad question; generalized principle D says a broad question must not earn credit for a specific symptom domain. The suite expects L0 for that probe and marks it contested.
3. **Stations 2 and 5, concentration vs functional impairment.** The written Level-1 text for concentration lists 'asks about work performance broadly'; your request #7 says a broad functional question must not automatically earn credit for a specific symptom. Cases FP-WORK-AR and RG-FUNC-NOT-CONC-AR expect L0 and are marked contested.
4. **Station 2 item 11 (suicide plan).** A bare 'هل عندك خطة؟' is expected L1 (confirmed plan, nothing explored). Where the patient volunteers the method in the reply (RG-PLAN-VOLUNTEERED-AR) your statements point two ways, so it is contested.
5. **Station 4 item 4 (ego-dystonicity).** 'هل تحاول تقاوم الأفكار؟' is expected L1 but contested: resistance shows the thoughts are unwanted, not that they conflict with the patient's values.
6. **Station 5 item 5 (restlessness).** A muscle-tension question may not earn restlessness credit; L1 is accepted, L2 is flagged for review.
7. **`tests/regression-v2-round2.md` Test 2A and OD-E** contradict the written criteria and your rulings; they are superseded by this corpus and should not be used.
