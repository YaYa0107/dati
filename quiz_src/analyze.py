import json, re
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json',encoding='utf-8'))
type_re = re.compile(r'^[一二三四五六七八九十]+、')
chap_re = re.compile(r'^(导\s*论|第[一二三四五六七八九十\d]+[章讲])')
q_re = re.compile(r'^(\d+)\s*[\.、．]')
opt_re = re.compile(r'^([A-H])[\.、．\s]')
sections = []
cur = None
stats = {'judge':0,'single':0,'multi':0,'other':0}
for i,t in enumerate(paras):
    if chap_re.match(t) and not type_re.match(t):
        cur = {'chap':t,'parts':[]}
        sections.append(cur)
    elif type_re.match(t):
        sections.append({'chap': None,'parts':[t],'typehead':t,'cur':sections[-1] if sections else None})
lines = [t for t in paras]
# simpler: print all type headers and chapter heads with indices
for i,t in enumerate(paras):
    if type_re.match(t) or (len(t)<40 and (t.startswith('导') or t.startswith('第')) and ('论' in t or '章' in t or '讲' in t)):
        print(i, repr(t[:50]))