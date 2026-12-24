
import json, re, collections
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json', encoding='utf-8'))
qsep = '[' + chr(0x002E) + chr(0x3001) + chr(0x3002) + ']'
type_re = re.compile(r'^(一|二|三|四|五)' + chr(0x3001) + r'\s*(判断题|单项选择题|多项选择题|单选题|多选题|判断)')
q_re = re.compile(r'^(\d+)\s*' + qsep + r'\s*(.*)$')
chapkey = None; mode = None; in_ans = False
for i, t in enumerate(paras):
    tt = t.strip()
    if not tt: continue
    mt = type_re.match(tt)
    if ('参考答案' in tt) and (not mt):
        in_ans = True; continue
    if mt:
        mode = 'x'; continue
    if in_ans: continue
    if not mode: continue
    mq = q_re.match(tt)
    if mq and 5 <= i <= 13:
        print('Q match at', i, mq.group(1))
