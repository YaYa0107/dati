import urllib.request, sys
url = sys.argv[1]
src = urllib.request.urlopen(url).read().decode('utf-8')
exec(compile(src, 'parse_src.py', 'exec'))