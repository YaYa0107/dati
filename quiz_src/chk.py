import json, re
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json',encoding='utf-8'))
t = paras[10]
print(repr(t))
print('fullmatch 一、:', re.match(r'^(一|二|三|四|五)、', t) is not None)
print('startswith:', t.startswith('一、'))
import unicodedata
print([unicodedata.name(c) if unicodedata.category(c).startswith('P') else c for c in t[:6]])