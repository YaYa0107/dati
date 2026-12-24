import json, sys
from docx import Document
doc = Document(r'C:\Users\lyq15\Desktop\2026习思想参考习题.docx')
out = []
for p in doc.paragraphs:
    t = p.text.strip()
    if t:
        out.append(t)
print(len(out))
open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json','w',encoding='utf-8').write(json.dumps(out, ensure_ascii=False, indent=1))