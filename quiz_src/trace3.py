
import json, re, collections
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json', encoding='utf-8'))
NUMD = chr(0x3002)
qsep = '[' + chr(0x002E) + chr(0x3001) + NUMD + ']'
type_re = re.compile(r'^(一|二|三|四|五)' + chr(0x3001) + r'\s*(判断题|单项选择题|多项选择题|单选题|多选题|判断)')
q_re = re.compile(r'^(\d+)\s*' + qsep + r'\s*(.*)$')
chapnum_re = re.compile(r'^(导\s*论|第[一二三四五六七八九十\d]+章|第十七讲|结语)')
chapkey = None; mode = None; in_ans = False; anschap = None
nq = 0
for i, t in enumerate(paras):
    if i > 145: break
    tt = t.strip()
    if not tt: continue
    mt = type_re.match(tt)
    if ('参考答案' in tt) and (not mt):
        in_ans = True; anschap = 'x'; print(i, 'ANS'); continue
    cm = chapnum_re.match(tt)
    if cm and (not mt) and ('参考答案' not in tt):
        chapkey = 'c'; mode = None; in_ans = False; print(i, 'CHAP'); continue
    if mt:
        mode = 'm'; print(i, 'TYPE', tt[:12]); continue
    if in_ans: continue
    if not (mode and chapkey): 
        if 5 <= i <= 13: print(i, 'DROP no mode/chapkey', mode, chapkey)
        continue
    mq = q_re.match(tt)
    if mq:
        nq += 1
        if i <= 13: print(i, 'Q', mq.group(1))
        continue
print('nq', nq)
