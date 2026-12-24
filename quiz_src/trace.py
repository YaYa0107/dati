
import json, re, collections
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json', encoding='utf-8'))
NUMD = chr(0x3002)
qsep = '[' + chr(0x002E) + chr(0x3001) + NUMD + ']'
type_re = re.compile(r'^(一|二|三|四|五)' + chr(0x3001) + r'\s*(判断题|单项选择题|多项选择题|单选题|多选题|判断)')
q_re = re.compile(r'^(\d+)\s*' + qsep + r'\s*(.*)$')
chapnum_re = re.compile(r'^(导\s*论|第[一二三四五六七八九十\d]+章|第十七讲|结语)')
for i, t in enumerate(paras):
    tt = t.strip()
    if not tt: continue
    if i in (4, 10, 11, 12, 111, 137, 138, 141):
        print(i, 'type_re:', bool(type_re.match(tt)), 'chap_re:', bool(chapnum_re.match(tt)), 'q_re:', bool(q_re.match(tt)), repr(tt[:24]))
