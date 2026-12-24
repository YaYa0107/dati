import json, re, collections, base64
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json', encoding='utf-8'))
BS = chr(92)
WS = BS + 's'
WSM = WS + '*'
DG = BS + 'd'
NUMD = chr(0x3002)
qsep = '[' + chr(0x002E) + chr(0x3001) + NUMD + ']'
type_re = re.compile('^(一|二|三|四|五)' + chr(0x3001) + WSM + '(判断题|单项选择题|多项选择题|单选题|多选题|判断)')
q_re = re.compile('^(' + DG + ')' + WSM + qsep + WSM + '(.*)$')
opt_re = re.compile('^([A-H])' + WSM + qsep + '?' + WSM + '?(.+)$')
chapnum_re = re.compile('^(导' + WSM + '论|第[一二三四五六七八九十' + DG + ']+章|第十七讲|结语)')
ansline_re = re.compile('(' + DG + ')' + WSM + qsep + '?' + WSM + '([√×ⅩⅹxX对错]|[A-H]{1,6}(?=[' + WS + chr(0x3001) + '.]|$))')
split_re = re.compile(WS + '{2,}|' + WS + '+(?=[B-H]' + WSM + qsep + '])')
def norm(chap):
    m = chapnum_re.match(chap)
    return re.sub(WS + '+', '', m.group(1)) if m else re.sub(WS + '+', '', chap)[:10]
def setmode(t):
    if '判断' in t: return 'judge'
    if '单选' in t: return 'single'
    if '多选' in t: return 'multi'
    return None
chapkey = None; mode = None; in_ans = False; anschap = None
questions = []; answers = collections.defaultdict(lambda: collections.defaultdict(dict))
curq = None; diag = []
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
        if re.match('^' + DG, tt):
            for num, val in ansline_re.findall(tt + ' '):
                v = val