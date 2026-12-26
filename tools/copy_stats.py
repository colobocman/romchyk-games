# -*- coding: utf-8 -*-
"""Розкладає stats.js із меню по іграх (сусідні теки). Після цього підніми CACHE у sw.js кожної зміненої гри."""
import os, shutil
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
for p in ('crane/js', 'tunnel/js', 'tunnel', '../romchyk-racing/js', '../romchyk-road/js', '../romchyk-train/js', '../romchyk-farm', '../romchyk-game'):
    f = p + '/stats.js'
    if os.path.exists(f) and open(f, 'rb').read() != open('stats.js', 'rb').read():
        shutil.copyfile('stats.js', f)
        print('оновлено', f)
