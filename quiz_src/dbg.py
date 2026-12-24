import json, re
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json',encoding='utf-8'))
type_re = re.compile(r'^(一|二|三|四|五)、\s*(判断题|单项选择题|多项选择题|单选题|多选题|判断)')
q_re = re.compile(r'^(\d+)\s*[\.、．]\s*(.*)$')
for i in (11,12,13,16):
    t = paras[i]
    print(i, type_re.match(t), bool(q_re.match(t.strip())), repr(t[:30]))
import collections
raw = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\parsed_raw.json',encoding='utf-8'))
print('questions by type:', collections.Counter(q['type'] for q in raw['questions']))
print('answers keys:', {k: {kk: len(vv) for kk,vv in v.items()} for k,v in raw['answers'].items()})