import json, re, collections
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json',encoding='utf-8'))
N = len(paras)
type_re = re.compile(r'^(一、|二、|三、)(判断题|单项选择题|多项选择题|单选题|多选题|判断)')
q_re = re.compile(r'^(\d+)\s*[\.、．]\s*(.*)$', re.S)
opt_re = re.compile(r'^([A-H])\s*[\.、．]\s*(.*)$', re.S)
chap_re = re.compile(r'^(导\s*论|第[一二三四五六七八九十\d]+章|第十七讲|结语)')
anshead_re = re.compile(r'参考答案')
# first pass: locate chapter blocks and their answer blocks
chap = None
mode = None   # None | 'judge' | 'single' | 'multi'
questions = []
answers = collections.defaultdict(dict)  # chapkey -> type -> {num: ans}
cur_ans_chap = None
cur_ans_type = None
chapkey = None
curq = None
def newtype(t):
    global mode
    if '判断' in t: mode='judge'
    elif '单选' in t: mode='single'
    elif '多选' in t: mode='multi'
    else: mode=None
    return mode
i = 0
issues = []
while i < N:
    t = paras[i]
    if anshead_re.search(t) and not type_re.match(t):
        m = re.match(r'^(.*?参考答案)$', t.strip())
        cur_ans_chap = t.strip().replace('参考答案','').strip()
        mode = 'ans'; cur_ans_type=None
        i+=1; continue
    if mode == 'ans':
        mt = type_re.match(t)
        if mt:
            newtype(t); cur_ans_type = mode
            i+=1; continue
        # parse answer entries like 1.√ 2.× or 1.B 2.AC
        ents = re.findall(r'(\d+)\s*[\.、．]?\s*([√×ABCDFX对错错]*[√×对错]?)', t)
        # more robust: findall pairs num + token
        for m2 in re.finditer(r'(\d+)\s*[\.、．]?\s*([√×对错]|[A-H]{1,8})', t):
            num = int(m2.group(1)); val = m2.group(2)
            if cur_ans_chap and cur_ans_type:
                answers[cur_ans_chap][num if False else cur_ans_type] = answers[cur_ans_chap].get(cur_ans_type, {})
                answers[cur_ans_chap][cur_ans_type][num] = val
        i+=1; continue
    if mode is None and chap_re.match(t) and not type_re.match(t):
        chapkey = t.strip()
        chap = t.strip()
        mode = None
        i+=1; continue
    mt = type_re.match(t)
    if mt and chapkey:
        newtype(t)
        i+=1; continue
    if mode and chapkey:
        mq = q_re.match(t)
        if mq:
            if curq:
                issues.append(('close', chapkey, curq['num'], i))
            curq = {'chap': chapkey, 'type': mode, 'num': int(mq.group(1)), 'stem': mq.group(2).strip(), 'opts': []}
            questions.append(curq)
            i+=1; continue
        mo = opt_re.match(t)
        if mo and curq is not None and mode in ('single','multi'):
            curq['opts'].append({'letter': mo.group(1), 'text': mo.group(2).strip()})
            i+=1; continue
        # continuation of stem or answer paragraph without marker
        if curq and not opt_re.match(t):
            if curq['opts']: curq['stem'] += t
            else: curq['stem'] += t
            i+=1; continue
    i+=1
# stats
cnt = collections.Counter((q['chap'], q['type']) for q in questions)
print('total questions', len(questions))
for c in dict.fromkeys(q['chap'] for q in questions):
    j = cnt.get((c,'judge'),0); s=cnt.get((c,'single'),0); m=cnt.get((c,'multi'),0)
    aj = len(answers.get(c,{}).get('judge',{})); as_=len(answers.get(c,{}).get('single',{})); am=len(answers.get(c,{}).get('multi',{}))
    print(f'{c[:24]:30} J {j:3}/{aj:3}  S {s:3}/{as_:3}  M {m:3}/{am:3}')
print('issues', issues[:20], len(issues))
json.dump({'questions':questions,'answers':{k:{kk:vv for kk,vv in v.items()} for k,v in answers.items()}}, open(r'D:\lyq15\Documents\deepseek\quiz_src\parsed_raw.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)