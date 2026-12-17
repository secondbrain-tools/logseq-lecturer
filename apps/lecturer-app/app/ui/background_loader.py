"""Deliver worker results on the UI thread; stale requests never reach widgets."""
from queue import Empty,Queue
from threading import Thread


class BackgroundLoader:
    def __init__(self,schedule,current_session):
        self.schedule=schedule;self.current_session=current_session
        self.revision=0;self.closed=False;self.results=Queue()
        self.schedule(50,self._drain)

    def invalidate(self):self.revision+=1

    def submit(self,session,load,accept,fail):
        self.invalidate();revision=self.revision
        def run():
            try:result=(True,load())
            except Exception as error:result=(False,error)
            self.results.put((revision,session,accept,fail,result))
        Thread(target=run,daemon=True).start()

    def _drain(self):
        if self.closed:return
        while True:
            try:revision,session,accept,fail,(ok,value)=self.results.get_nowait()
            except Empty:break
            if revision!=self.revision:continue
            try:
                if self.current_session()!=session:continue
            except Exception:continue
            if ok:
                try:accept(value)
                except Exception as error:fail(error)
            else:fail(value)
        if not self.closed:self.schedule(50,self._drain)

    def close(self):self.closed=True;self.invalidate()
