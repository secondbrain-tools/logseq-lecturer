"""Lossless mixed-content tokens; code spans/fences protect literal syntax."""
from dataclasses import dataclass
import csv,re

UUID=r'[0-9a-fA-F]{8}-(?:[0-9a-fA-F]{4}-){3}[0-9a-fA-F]{12}'
NODE=re.compile(r'\[\[('+UUID+r')\]\]')
FENCE=re.compile(r'^ {0,3}(`{3,}|~{3,})([^\n]*)\n?',re.M)
MACRO=re.compile(r'\{\{\s*renderer\s*:([^\s,}]+)\s*,\s*(.*?)\s*\}\}',re.S|re.I)
@dataclass(frozen=True)
class Lexeme:
    kind:str
    text:str
    raw:str
    start:int
    end:int
    destination:str|None=None
    label:str=''
    language:str|None=None
    block:bool=False
    macro:str|None=None

def _link(text,start):
    image=text.startswith('![',start);opening=start+1 if image else start
    if text[opening:opening+1]!='[':return None
    end=text.find(']',opening+1)
    if end<0 or text[end:end+2]!='](' or '\n' in text[opening:end]:return None
    index=end+2;depth=1;angle=False;quote=None
    for i in range(index,len(text)):
        char=text[i]
        if char=='\n':return None
        if i>index and text[i-1]=='\\':continue
        if char=='<' and quote is None:angle=True
        elif char=='>' and angle:angle=False
        elif char=='"' and not angle:quote=None if quote else '"'
        elif not angle and not quote:
            if char=='(':depth+=1
            elif char==')':
                depth-=1
                if depth==0:
                    value=text[index:i].strip();destination=value[1:value.find('>')] if value.startswith('<') and '>' in value else re.split(r'\s+"',value,maxsplit=1)[0]
                    return i+1,('image' if image else 'link'),destination,text[opening+1:end]
    return None

def lex_content(text):
    result=[];i=0;plain_start=0
    def emit(token):
        nonlocal plain_start
        if token.start>plain_start:result.append(Lexeme('markdown',text[plain_start:token.start],text[plain_start:token.start],plain_start,token.start))
        result.append(token);plain_start=token.end
    while i<len(text):
        if text[i]=='\\':i+=2;continue
        fence=FENCE.match(text,i)
        if fence:
            marker=fence[1];closing=re.compile(r'^ {0,3}'+re.escape(marker[0])+r'{'+str(len(marker))+r',}[ \t]*(?:\n|$)',re.M).search(text,fence.end());end=closing.end() if closing else len(text);body=text[fence.end():closing.start() if closing else len(text)]
            emit(Lexeme('code',body,text[i:end],i,end,language=fence[2].strip().split()[0] if fence[2].strip() else None,block=True));i=end;continue
        if text[i]=='`':
            marker=re.match(r'`+',text[i:])[0];closing=re.search(r'(?<!`)'+re.escape(marker)+r'(?!`)',text[i+len(marker):])
            if closing:
                end=i+len(marker)+closing.end();emit(Lexeme('code',text[i+len(marker):i+len(marker)+closing.start()],text[i:end],i,end,block=False));i=end;continue
        if text[i]=='$':
            marker='$$' if text.startswith('$$',i) else '$';closing=re.search(r'(?<!\\)'+re.escape(marker),text[i+len(marker):])
            if closing and closing.start()>0:
                end=i+len(marker)+closing.end();body=text[i+len(marker):i+len(marker)+closing.start()]
                if marker=='$$' or body.strip()==body:
                    emit(Lexeme('math',body,text[i:end],i,end,block=marker=='$$'));i=end;continue
        macro=MACRO.match(text,i)
        if macro:
            emit(Lexeme('macro',macro[2],macro[0],i,macro.end(),macro=macro[1].lower()));i=macro.end();continue
        link=_link(text,i) if text[i] in ('!','[') else None
        if link:
            end,kind,destination,label=link;native=NODE.fullmatch(destination)
            if native and kind=='link':emit(Lexeme('reference',native[1].lower(),text[i:end],i,end,label=label))
            else:emit(Lexeme(kind,text[i:end],text[i:end],i,end,destination=destination,label=label))
            i=end;continue
        node=NODE.match(text,i)
        if node:emit(Lexeme('reference',node[1].lower(),node[0],i,node.end()));i=node.end();continue
        i+=1
    if plain_start<len(text):result.append(Lexeme('markdown',text[plain_start:],text[plain_start:],plain_start,len(text)))
    return tuple(result)

def drawio_address(arguments):
    # Only the first renderer argument names the asset; later arguments set
    # display options (for example the height in ", 480").
    filename=arguments.partition(',')[0].strip()
    return 'assets/storages/logseq-drawio-plugin/'+filename

def media_addresses(text):
    for token in lex_content(text):
        if token.kind in ('image','link'):yield token.destination
        elif token.kind=='macro' and token.macro in ('drawio','drawio-puppeteer','drawio_puppeteer'):
            yield drawio_address(token.text)
