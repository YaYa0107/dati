import json, re, collections
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json', encoding='utf-8'))
S = chr(92) + 's'          # backslash-s
SD = chr(92) + 's*'
D = chr(92) + 'd'
NUMD = chr(0x3002)
qsep = '[' + chr(0x002E) + chr(0x3001) + NUMD + ']'
type_re = re.compile('^(一|二|三|四|五)' + chr(0x3001) + SD + '(判断题|单项选择题|多项选择题|单选题|多选题|判断)')
q_re = re.compile('^(' + D + ')\s*' + qsep + SD + '(.*)$'.replace(chr(92)+'s', S))
opt_re = re.compile('^([A-H])' + SD + '*' + qsep + '?' + SD + '?(.+)$')
chapnum_re = re.compile('^(导' + SD + '*论|第[一二三四五六七八九十' + D + ']+章|第十七讲|结语)')
ansnum_re = re.compile('^' + D, ),
def norm(chap):
    m = chapnum_re.match(chap)
    return re.sub(S + '+', '', m.group(1)) if m else re.sub(S + '+', '', chap)[:10]
def setmode(t):
    if '判断' in t: return 'judge'
    if '单选' in t: return 'single'
    if '多选' in t: return 'multi'
    return None
chapkey = None; mode = None; in_ans = False; anschap = None
questions = []; answers = collections.defaultdict(lambda: collections.defaultdict(dict))
curq = None; diag = []
ansline_re = re.compile('(' + D + ')' + SD + '*' + qsep + '?' + SD + '*([√×ⅩⅹxX对错]|[A-H]{1,6}(?=[' + SD + chr(0x3001) + '.]|$))')
for i, t in enumerate(paras):
    tt = t.strip()
    if not tt: continue
    mt = type_re.match(tt)
    if ('参考答案' in tt) and (not mt):
        in_ans = True; anschap = norm(tt); continue
    cm = chapnum_re.match(tt)
    if cm and (not mt) and ('参考答案' not in tt):
        chapkey = norm(tt); mode = None; curq = None; in_ans = False; continue
    if mt:
        mode = setmode(tt); curq = None; continue
    if in_ans:
        if re.match('^' + D, tt):
            for num, val in ansline_re.findall(tt + ' '):
                v = val
                if v in ('Ⅹ', 'ⅹ', 'x', 'X', '错'): v = '×'
                if v == '对': v = '√'
                answers[anschap][str(mode)][int(num)] = v
        else:
            diag.append((i, 'UNPARSED_ANS', tt[:60]))
        continue
    if not (mode and chapkey): continue
    mq = q_re.match(tt)
    if mq:
        curq = {'chap': chapkey, 'type': mode, 'num': int(mq.group(1)), 'stem': mq.group(2).strip(), 'opts': []}
        questions.append(curq); continue
    if mode in ('single', 'multi') and re.match('^[A-H]', tt):
        pieces = re.split(S + '{2,}|' + S + '+(?=[B-H]' + SD + '*' + qsep + '])', tt)
        got = False
        for pc in pieces:
            mo = opt_re.match(pc.strip())
            if mo and curq is not None:
                curq['opts'].append([mo.group(1), mo.group(2).strip()]); got = True
        if not got:
            mo = opt_re.match(tt)
            if mo and curq is not None: curq['opts'].append([mo.group(1), mo.group(2).strip()])
            else: diag.append((i, 'UNPARSED_OPT', tt[:60]))
        continue
    if curq is not None:
        if curq['opts']: curq['opts'][-1][1] += tt
        else: curq['stem'] += tt
        continue
    diag.append((i, 'SKIP', tt[:60]))
cnt = collections.Counter((q['chap'], q['type']) for q in questions)
lines = ['total questions %d' % len(questions)]
for c in dict.fromkeys(q['chap'] for q in questions):
    j = cnt.get((c, 'judge'), 0); s = cnt.get((c, 'single'), 0); m = cnt.get((c, 'multi'), 0)
    aj = len(answers.get(c, {}).get('judge', {})); as_ = len(answers.get(c, {}).get('single', {})); am = len(answers.get(c, {}).get('multi', {}))
    flag = '' if (j == aj and s == as_ and m == am) else '  <-- MISMATCH'
    lines.append('%s J %d/%d S %d/%d M %d/%d%s' % (c, j, aj, s, as_, m, am, flag))
    for typ, n in (('judge', j), ('single', s), ('multi', m)):
        want = set(range(1, n + 1)); have = set(answers.get(c, {}).get(typ, {}).keys())
        if want - have or have - want: lines.append('   %s missing %s extra %s' % (typ, sorted(want - have), sorted(have - want)))
lines.append('--- diag ---')
for d in diag: lines.append(str(d))
open(r'D:\lyq15\Documents\deepseek\quiz_src\diag.txt', 'w', encoding='utf-8').write(chr(10).join(lines))
json.dump({'questions': questions, 'answers': {k: {kk: vv for kk, vv in v.items()} for k, v in answers.items()}},
          open(r'D:\lyq15\Documents\deepseek\quiz_src\parsed_raw.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print('done', len(questions))