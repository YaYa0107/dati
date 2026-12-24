import json
paras = json.load(open(r'D:\lyq15\Documents\deepseek\quiz_src\docx_text.json',encoding='utf-8'))
print('== 137-152 ==')
for i in range(137,153): print(i, repr(paras[i][:80]))
print('== 2544-2560 ==')
for i in range(2544,2561): print(i, repr(paras[i][:80]))
print('== 2655-2666 ==')
for i in range(2655,2666): print(i, repr(paras[i][:80]))
print('== total', len(paras))