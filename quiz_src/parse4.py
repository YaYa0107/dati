import json, re, collections
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json',encoding='utf-8'))
N = len(paras)
type_re = re.compile(r'^(一|二|三|四|五)\s*[、.．]\s*(判断题|单项选择题|多项选择题|单选题|多选题|判断)')
q_re = re.compile(r'^(\d+)\s*[\.、．]\s*(.*)
opt_re = re.compile(r'^([A-H])\s*[\.、．]?\s*(.+)$')
chapnum_re = re.compile(r'^(导\s*论|第[一二三四五六七八九十\d]+章|第十七讲|结语)')
diag = []
def norm(chap):
    m = re.match(r'^(导\s*论|第[一二三四五六七八九十\d]+章|第十七讲|结语)', chap)
    return re.sub(r'\s+','',m.group(1)) if m else re.sub(r'\s+','',chap)[:10]
def setmode(t):
    if '判断' in t: return 'judge'
    if '单选' in t: return 'single'
    if '多选' in t: return 'multi'
    return None
chapkey=None; mode=None; in_ans=False; anschap=None
questions=[]; answers=collections.defaultdict(lambda: collections.defaultdict(dict))
curq=None
def parse_ans_line(tt):
    found = re.findall(r'(\d+)\s*[\.、．]?\s*([√×ⅩⅹxX对错]|对|错|[A-H]{1,6}(?=[\s、．]|$))', tt+' ')
    return found
for i,t in enumerate(paras):
    tt = t.strip()
    if not tt: continue
    mt = type_re.match(tt)
    # answer section header
    if ('参考答案' in tt) and (not mt):
        in_ans = True; anschap = norm(tt); diag.append((i,'ANSHEAD',anschap)); continue
    # chapter header (also ends any answer section)
    cm = chapnum_re.match(tt)
    if cm and (not mt) and ('参考答案' not in tt):
        chapkey = norm(tt); mode = None; curq = None; in_ans = False
        diag.append((i,'CHAP',chapkey)); continue
    if mt:
        mode = setmode(tt); curq = None
        diag.append((i,'TYPE',tt[:14], 'ans' if in_ans else 'q')); continue
    if in_ans:
        if re.match(r'^\d+', tt):
            for num, val in parse_ans_line(tt):
                v = val
                if v in ('Ⅹ','ⅹ','x','X','错'): v='×'
                if v in ('对',): v='√'
                if v in ('√','×') or re.fullmatch(r'[A-H]{1,6}', v):
                    answers[anschap][mode][int(num)] = v
        else:
            diag.append((i,'UNPARSED_ANS', tt[:50]))
        continue
    # question section
    if not (mode and chapkey): continue
    mq = q_re.match(tt)
    if mq:
        curq = {'chap': chapkey, 'type': mode, 'num': int(mq.group(1)), 'stem': mq.group(2).strip(), 'opts': []}
        questions.append(curq); continue
    # options: may be multiple per line, e.g. 'A.xxx   B.yyy'
    if mode in ('single','multi') and re.match(r'^[A-H]', tt):
        parts = re.split(r'(?<![A-Za-z0-9])([B-H])\s*[\.、．]', tt)
        # simpler: findall letters at start or after spaces
        pieces = re.split(r'\s{2,}|\s+(?=[B-H]\s*[\.、．])', tt)
        ok = False
        for pc in pieces:
            mo = opt_re.match(pc.strip())
            if mo and curq is not None:
                curq['opts'].append([mo.group(1), mo.group(2).strip()]); ok=True
        if not ok:
            mo = opt_re.match(tt)
            if mo and curq is not None: curq['opts'].append([mo.group(1), mo.group(2).strip()])
            else: diag.append((i,'UNPARSED_OPT', tt[:50]))
        continue
    if curq is not None:
        if curq['opts']: curq['opts'][-1][1] += tt
        else: curq['stem'] += tt
        continue
    diag.append((i,'SKIP', tt[:50]))
# report
cnt = collections.Counter((q['chap'], q['type']) for q in questions)
lines = ['total questions %d' % len(questions)]
chapters = list(dict.fromkeys(q['chap'] for q in questions))
for c in chapters:
    j=cnt.get((c,'judge'),0); s=cnt.get((c,'single'),0); m=cnt.get((c,'multi'),0)
    aj=len(answers.get(c,{}).get('judge',{})); as_=len(answers.get(c,{}).get('single',{})); am=len(answers.get(c,{}).get('multi',{}))
    flag='' if (j==aj and s==as_ and m==am) else '  <-- MISMATCH'
    lines.append(f'{c:12} J {j:3}/{aj:3}  S {s:3}/{as_:3}  M {m:3}/{am:3}{flag}')
    # missing numbers
    for typ, n, ad in (('judge',j,aj),('single',s,as_),('multi',m,am)):
        want = set(range(1, n+1)); have = set(answers.get(c,{}).get(typ,{}).keys())
        if want-have or have-want:
            lines.append(f'   {typ}: missing {sorted(want-have)} extra {sorted(have-want)}')
lines.append('--- diag (non-CHAP/TYPE) ---')
for d in diag:
    if d[1] not in ('CHAP','TYPE'): lines.append(str(d))
open(r'D:\lyq15\Documents\deepseek\quiz_src\diag.txt','w',encoding='utf-8').write('\n'.join(lines))
json.dump({'questions':questions,'answers':{k:{kk:vv for kk,vv in v.items()} for k,v in answers.items()}}, open(r'D:\lyq15\Documents\deepseek\quiz_src\parsed_raw.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
print('done'))
opt_re = re.compile(r'^([A-H])\s*[\.、．]?\s*(.+)$')
chapnum_re = re.compile(r'^(导\s*论|第[一二三四五六七八九十\d]+章|第十七讲|结语)')
diag = []
def norm(chap):
    m = re.match(r'^(导\s*论|第[一二三四五六七八九十\d]+章|第十七讲|结语)', chap)
    return re.sub(r'\s+','',m.group(1)) if m else re.sub(r'\s+','',chap)[:10]
def setmode(t):
    if '判断' in t: return 'judge'
    if '单选' in t: return 'single'
    if '多选' in t: return 'multi'
    return None
chapkey=None; mode=None; in_ans=False; anschap=None
questions=[]; answers=collections.defaultdict(lambda: collections.defaultdict(dict))
curq=None
def parse_ans_line(tt):
    found = re.findall(r'(\d+)\s*[\.、．]?\s*([√×ⅩⅹxX对错]|对|错|[A-H]{1,6}(?=[\s、．]|$))', tt+' ')
    return found
for i,t in enumerate(paras):
    tt = t.strip()
    if not tt: continue
    mt = type_re.match(tt)
    # answer section header
    if ('参考答案' in tt) and (not mt):
        in_ans = True; anschap = norm(tt); diag.append((i,'ANSHEAD',anschap)); continue
    # chapter header (also ends any answer section)
    cm = chapnum_re.match(tt)
    if cm and (not mt) and ('参考答案' not in tt):
        chapkey = norm(tt); mode = None; curq = None; in_ans = False
        diag.append((i,'CHAP',chapkey)); continue
    if mt:
        mode = setmode(tt); curq = None
        diag.append((i,'TYPE',tt[:14], 'ans' if in_ans else 'q')); continue
    if in_ans:
        if re.match(r'^\d+', tt):
            for num, val in parse_ans_line(tt):
                v = val
                if v in ('Ⅹ','ⅹ','x','X','错'): v='×'
                if v in ('对',): v='√'
                if v in ('√','×') or re.fullmatch(r'[A-H]{1,6}', v):
                    answers[anschap][mode][int(num)] = v
        else:
            diag.append((i,'UNPARSED_ANS', tt[:50]))
        continue
    # question section
    if not (mode and chapkey): continue
    mq = q_re.match(tt)
    if mq:
        curq = {'chap': chapkey, 'type': mode, 'num': int(mq.group(1)), 'stem': mq.group(2).strip(), 'opts': []}
        questions.append(curq); continue
    # options: may be multiple per line, e.g. 'A.xxx   B.yyy'
    if mode in ('single','multi') and re.match(r'^[A-H]', tt):
        parts = re.split(r'(?<![A-Za-z0-9])([B-H])\s*[\.、．]', tt)
        # simpler: findall letters at start or after spaces
        pieces = re.split(r'\s{2,}|\s+(?=[B-H]\s*[\.、．])', tt)
        ok = False
        for pc in pieces:
            mo = opt_re.match(pc.strip())
            if mo and curq is not None:
                curq['opts'].append([mo.group(1), mo.group(2).strip()]); ok=True
        if not ok:
            mo = opt_re.match(tt)
            if mo and curq is not None: curq['opts'].append([mo.group(1), mo.group(2).strip()])
            else: diag.append((i,'UNPARSED_OPT', tt[:50]))
        continue
    if curq is not None:
        if curq['opts']: curq['opts'][-1][1] += tt
        else: curq['stem'] += tt
        continue
    diag.append((i,'SKIP', tt[:50]))
# report
cnt = collections.Counter((q['chap'], q['type']) for q in questions)
lines = ['total questions %d' % len(questions)]
chapters = list(dict.fromkeys(q['chap'] for q in questions))
for c in chapters:
    j=cnt.get((c,'judge'),0); s=cnt.get((c,'single'),0); m=cnt.get((c,'multi'),0)
    aj=len(answers.get(c,{}).get('judge',{})); as_=len(answers.get(c,{}).get('single',{})); am=len(answers.get(c,{}).get('multi',{}))
    flag='' if (j==aj and s==as_ and m==am) else '  <-- MISMATCH'
    lines.append(f'{c:12} J {j:3}/{aj:3}  S {s:3}/{as_:3}  M {m:3}/{am:3}{flag}')
    # missing numbers
    for typ, n, ad in (('judge',j,aj),('single',s,as_),('multi',m,am)):
        want = set(range(1, n+1)); have = set(answers.get(c,{}).get(typ,{}).keys())
        if want-have or have-want:
            lines.append(f'   {typ}: missing {sorted(want-have)} extra {sorted(have-want)}')
lines.append('--- diag (non-CHAP/TYPE) ---')
for d in diag:
    if d[1] not in ('CHAP','TYPE'): lines.append(str(d))
open(r'D:\lyq15\Documents\deepseek\quiz_src\diag.txt','w',encoding='utf-8').write('\n'.join(lines))
json.dump({'questions':questions,'answers':{k:{kk:vv for kk,vv in v.items()} for k,v in answers.items()}}, open(r'D:\lyq15\Documents\deepseek\quiz_src\parsed_raw.json','w',encoding='utf-8'), ensure_ascii=False, indent=1)
print('done')