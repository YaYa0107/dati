import json, re, collections
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json',encoding='utf-8'))
N = len(paras)
type_re = re.compile(r'^(一|二|三|四|五)、\s*(判断题|单项选择题|多项选择题|单选题|多选题|判断)')
q_re = re.compile(r'^(\d+)\s*[\.、．]\s*(.*)$', re.S)
opt_re = re.compile(r'^([A-H])\s*[\.、．]\s*(.*)$', re.S)
chap_re = re.compile(r'^(导\s*论|第[一二三四五六七八九十\d]+章|第十七讲|结语)\s', )
chap_re2 = re.compile(r'^(导\s*论|第[一二三四五六七八九十\d]+章|第十七讲|结语)')
def is_answer_line(t):
    # like '1.√ 2.× ...' or '1.B 2.AC ...' - starts with digits, tokens are letters/symbols only
    if not re.match(r'^\d+\s*[\.、．]?', t): return False
    body = re.sub(r'^\d+\s*[\.、．]?\s*', '', t)
    toks = body.split()
    if not toks: return False
    for tk in toks:
        if not re.fullmatch(r'[√×对错ABCDFX]+', tk): return False
    return True
chapkey = None; section = None; mode = None; in_ans = False
questions = []; answers = collections.defaultdict(lambda: collections.defaultdict(dict))
curq = None; anschap = None
def setmode(t):
    global mode
    if '判断' in t: mode = 'judge'
    elif '单选' in t: mode = 'single'
    elif '多选' in t: mode = 'multi'
for i,t in enumerate(paras):
    tt = t.strip()
    if not tt: continue
    if '参考答案' in tt and not type_re.match(tt):
        in_ans = True; anschap = tt.replace('参考答案','').strip()
        chapkey = anschap
        continue
    mt = type_re.match(tt)
    if in_ans:
        if mt:
            setmode(tt); continue
        if is_answer_line(tt):
            for m2 in re.finditer(r'(\d+)\s*[\.、．]?\s*([√×对错]|[A-H]{1,8})', tt):
                answers[anschap][mode][int(m2.group(1))] = m2.group(2)
        else:
            print('UNPARSED ANS', i, repr(tt[:60]))
        continue
    if chap_re2.match(tt) and not mt:
        chapkey = tt.strip(); continue
    if mt and chapkey:
        in_ans=False; setmode(tt); curq=None; continue
    if not (mode and chapkey): continue
    mq = q_re.match(tt)
    if mq:
        curq = {'chap': chapkey, 'type': mode, 'num': int(mq.group(1)), 'stem': mq.group(2).strip(), 'opts': []}
        questions.append(curq); continue
    mo = opt_re.match(tt)
    if mo and curq is not None and mode in ('single','multi'):
        curq['opts'].append([mo.group(1), mo.group(2).strip()]); continue
    if curq is not None:
        if curq['opts']: curq['opts'][-1][1] += tt
        else: curq['stem'] += tt
        continue
    print('SKIP', i, repr(tt[:50]))
cnt = collections.Counter((q['chap'], q['type']) for q in questions)
print('total questions', len(questions))
ok=True
for c in dict.fromkeys(q['chap'] for q in questions):
    j=cnt.get((c,'judge'),0); s=cnt.get((c,'single'),0); m=cnt.get((c,'multi'),0)
    aj=len(answers.get(c,{}).get('judge',{})); as_=len(answers.get(c,{}).get('single',{})); am=len(answers.get(c,{}).get('multi',{}))
    flag = '' if (j==aj and s==as_ and m==am) else '  <-- MISMATCH'
    print(f'{c[:26]:32} J {j:3}/{aj:3}  S {s:3}/{as_:3}  M {m:3}/{am:3}{flag}')
    if flag: ok=False
json.dump({'questions':questions,'answers':{k:{kk:vv for kk,vv in v.items()} for k,v in answers.items()}}, open(r'D:\lyq15\Documents\deepseek\quiz_src\parsed_raw.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)