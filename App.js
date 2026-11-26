import React, { useState, useEffect, useMemo } from 'react';
import { View, Text, Pressable, FlatList, Dimensions, StatusBar, Platform, Modal, ScrollView } from 'react-native';
import Svg, { Polyline, Path, Line } from 'react-native-svg';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { generateLevel, isFree, DIRS, TOTAL_LEVELS, difficulty } from './src/generator';
import { THEMES } from './src/themes';

const TOP = Platform.OS === 'ios' ? 54 : (StatusBar.currentHeight || 24) + 10;

const Btn = ({ T, label, onPress, solid = true }) => (
  <Pressable onPress={onPress} style={{ backgroundColor: solid ? T.accent : T.card, paddingVertical: 16, borderRadius: 18, marginVertical: 8, alignItems: 'center', width: 260 }}>
    <Text style={{ color: solid ? '#fff' : T.text, fontSize: 18, fontWeight: '700' }}>{label}</Text>
  </Pressable>
);

function Header({ T, title, onBack, right }) {
  return (
    <View style={{ paddingTop: TOP, paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
      <Pressable onPress={onBack} hitSlop={12}><Text style={{ fontSize: 34, color: T.text }}>‹</Text></Pressable>
      <Text style={{ fontSize: 20, fontWeight: '800', color: T.text }}>{title}</Text>
      <Pressable onPress={right} hitSlop={12}><Text style={{ fontSize: 26, color: T.text }}>{right ? '⚙' : '  '}</Text></Pressable>
    </View>
  );
}

function Game({ level, T, onBack, onWin, onNext, onThemes }) {
  const lvl = useMemo(() => generateLevel(level), [level]);
  const { rows, cols } = lvl;
  const [arrows, setArrows] = useState(() => lvl.arrows.map((a) => ({ ...a, moving: false })));
  const [lives, setLives] = useState(3);
  const [hints, setHints] = useState(3);
  const [hint, setHint] = useState(null);
  const [bad, setBad] = useState(null);
  const [rays, setRays] = useState(true);
  const [done, setDone] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const anyMoving = arrows.some((a) => a.moving);

  const { width, height } = Dimensions.get('window');
  const cell = Math.min((width - 32) / cols, (height * 0.6) / rows);
  const bw = cell * cols, bh = cell * rows;
  const sw = Math.max(2.5, cell * 0.12);
  const P = (p) => `${(p.c + 0.5) * cell},${(p.r + 0.5) * cell}`;

  useEffect(() => {
    if (!anyMoving) return;
    const t = setInterval(() => {
      setArrows((prev) =>
        prev
          .map((a) => {
            if (!a.moving) return a;
            const h = a.cells[a.cells.length - 1];
            const nh = { r: h.r + DIRS[a.dir][0], c: h.c + DIRS[a.dir][1] };
            return { ...a, cells: [...a.cells.slice(1), nh] };
          })
          .filter((a) => !(a.moving && a.cells.every((x) => x.r < 0 || x.r >= rows || x.c < 0 || x.c >= cols)))
      );
    }, 40);
    return () => clearInterval(t);
  }, [anyMoving]);

  useEffect(() => {
    if (arrows.length === 0 && !done) { setDone(true); onWin(); }
  }, [arrows]);

  const press = (e) => {
    if (lives <= 0 || done) return;
    const { locationX: x, locationY: y } = e.nativeEvent;
    let best = null, bd = cell * 0.75;
    arrows.forEach((a) => {
      if (a.moving) return;
      a.cells.forEach((p) => {
        const d = Math.hypot((p.c + 0.5) * cell - x, (p.r + 0.5) * cell - y);
        if (d < bd) { bd = d; best = a; }
      });
    });
    if (!best) return;
    setHint(null);
    if (isFree(arrows, best, rows, cols)) {
      setArrows((prev) => prev.map((a) => (a.id === best.id ? { ...a, moving: true } : a)));
    } else {
      setBad(best.id);
      setTimeout(() => setBad(null), 350);
      setLives((l) => l - 1);
    }
  };

  const useHint = () => {
    if (hints <= 0) return;
    const f = arrows.find((a) => !a.moving && isFree(arrows, a, rows, cols));
    if (f) { setHint(f.id); setHints((h) => h - 1); }
  };

  const edge = (a) => {
    const h = a.cells[a.cells.length - 1];
    const x = (h.c + 0.5) * cell, y = (h.r + 0.5) * cell;
    return [x, y, a.dir === 1 ? bw : a.dir === 3 ? 0 : x, a.dir === 0 ? 0 : a.dir === 2 ? bh : y];
  };

  const head = (a) => {
    const h = a.cells[a.cells.length - 1];
    const [dr, dc] = DIRS[a.dir];
    const cx = (h.c + 0.5) * cell, cy = (h.r + 0.5) * cell;
    const L = cell * 0.4, W = cell * 0.22;
    const tx = cx + dc * L, ty = cy + dr * L;
    return `M${tx},${ty} L${cx - dr * W},${cy + dc * W} L${cx + dr * W},${cy - dc * W} Z`;
  };

  const col = (a) => (a.id === bad ? T.bad : a.id === hint ? T.hint : T.line);

  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <Header T={T} title={`Level ${level}`} onBack={onBack} right={onThemes} />
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 }}>
        <View style={{ backgroundColor: T.line, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 }}>
          <Text style={{ color: T.bg, fontWeight: '800', fontSize: 18 }}>➤ {arrows.length}</Text>
        </View>
        <Text style={{ fontSize: 28 }}>
          {[0, 1, 2].map((i) => <Text key={i} style={{ color: T.heart, opacity: i < lives ? 1 : 0.2 }}>♥ </Text>)}
        </Text>
        <View style={{ backgroundColor: T.card, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 8 }}>
          <Text style={{ color: T.accent, fontWeight: '800' }}>{difficulty(level)}</Text>
        </View>
      </View>
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Pressable onPress={press} style={{ width: bw, height: bh, backgroundColor: T.board, borderRadius: 14, overflow: 'hidden' }}>
          <View pointerEvents="none">
            <Svg width={bw} height={bh}>
              {rays && arrows.filter((a) => !a.moving).map((a) => {
                const [x1, y1, x2, y2] = edge(a);
                return <Line key={'r' + a.id} x1={x1} y1={y1} x2={x2} y2={y2} stroke={T.ray} strokeWidth={Math.max(1.5, sw * 0.5)} />;
              })}
              {arrows.map((a) => (
                <React.Fragment key={a.id}>
                  <Polyline points={a.cells.map(P).join(' ')} fill="none" stroke={col(a)} strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" />
                  <Path d={head(a)} fill={col(a)} />
                </React.Fragment>
              ))}
            </Svg>
          </View>
        </Pressable>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 50, paddingBottom: 40 }}>
        <Pressable onPress={useHint} style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: T.card, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 28 }}>💡</Text>
          <View style={{ position: 'absolute', top: 0, right: 0, backgroundColor: T.accent, borderRadius: 11, minWidth: 22, height: 22, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ color: '#fff', fontWeight: '800' }}>{hints}</Text>
          </View>
        </Pressable>
        <Pressable onPress={() => setRays(!rays)} style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: T.card, borderWidth: 3, borderColor: rays ? T.accent : T.ray, alignItems: 'center', justifyContent: 'center' }}>
          <Text style={{ fontSize: 30, color: T.text }}>#</Text>
        </Pressable>
      </View>
      <Modal transparent visible={done || lives <= 0} animationType="fade">
        <View style={{ flex: 1, backgroundColor: '#0008', alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ backgroundColor: T.bg, padding: 28, borderRadius: 24, alignItems: 'center' }}>
            <Text style={{ fontSize: 26, fontWeight: '800', color: T.text, marginBottom: 12 }}>{done ? '🎉 Level Complete!' : '💔 Out of hearts'}</Text>
            {done && level < TOTAL_LEVELS && <Btn T={T} label="Next level" onPress={onNext} />}
            {!done && <Btn T={T} label="Try again" onPress={() => { setAttempt(attempt + 1); onNext(level, true); }} />}
            <Btn T={T} solid={false} label="Levels" onPress={onBack} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

export default function App() {
  const [screen, setScreen] = useState('home');
  const [level, setLevel] = useState(1);
  const [run, setRun] = useState(0);
  const [unlocked, setUnlocked] = useState(1);
  const [themeId, setThemeId] = useState('mint');
  const [ready, setReady] = useState(false);
  const T = THEMES.find((t) => t.id === themeId) || THEMES[0];

  useEffect(() => {
    AsyncStorage.getItem('arrows_save').then((s) => {
      if (s) { const d = JSON.parse(s); setUnlocked(d.unlocked || 1); setThemeId(d.themeId || 'mint'); }
    }).finally(() => setReady(true));
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem('arrows_save', JSON.stringify({ unlocked, themeId })); }, [unlocked, themeId, ready]);

  const play = (n) => { setLevel(n); setRun((r) => r + 1); setScreen('game'); };
  if (!ready) return <View style={{ flex: 1, backgroundColor: T.bg }} />;

  let body;
  if (screen === 'game') {
    body = (
      <Game key={run} level={level} T={T} onBack={() => setScreen('levels')} onThemes={() => setScreen('themes')}
        onWin={() => setUnlocked((u) => Math.max(u, Math.min(TOTAL_LEVELS, level + 1)))}
        onNext={(n, retry) => play(retry ? level : level + 1)} />
    );
  } else if (screen === 'levels') {
    body = (
      <View style={{ flex: 1, backgroundColor: T.bg }}>
        <Header T={T} title="Levels" onBack={() => setScreen('home')} />
        <FlatList data={Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1)} numColumns={5} keyExtractor={(i) => String(i)} contentContainerStyle={{ padding: 12 }}
          renderItem={({ item }) => {
            const open = item <= unlocked;
            return (
              <Pressable disabled={!open} onPress={() => play(item)} style={{ flex: 1, aspectRatio: 1, margin: 5, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: open ? (item < unlocked ? T.accent : T.card) : T.ray, opacity: open ? 1 : 0.5 }}>
                <Text style={{ fontWeight: '800', fontSize: 16, color: item < unlocked ? '#fff' : T.text }}>{open ? item : '🔒'}</Text>
              </Pressable>
            );
          }} />
      </View>
    );
  } else if (screen === 'themes') {
    body = (
      <View style={{ flex: 1, backgroundColor: T.bg }}>
        <Header T={T} title="Themes" onBack={() => setScreen(run ? 'levels' : 'home')} />
        <ScrollView contentContainerStyle={{ padding: 16 }}>
          {THEMES.map((t) => (
            <Pressable key={t.id} onPress={() => setThemeId(t.id)} style={{ backgroundColor: t.bg, borderRadius: 18, padding: 16, marginBottom: 12, borderWidth: 3, borderColor: t.id === themeId ? t.accent : 'transparent', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text style={{ fontSize: 18, fontWeight: '800', color: t.text }}>{t.name}{t.id === themeId ? '  ✓' : ''}</Text>
              <View style={{ flexDirection: 'row', gap: 6 }}>
                {[t.board, t.line, t.ray, t.accent].map((c, i) => <View key={i} style={{ width: 24, height: 24, borderRadius: 12, backgroundColor: c, borderWidth: 1, borderColor: '#8884' }} />)}
              </View>
            </Pressable>
          ))}
        </ScrollView>
      </View>
    );
  } else {
    body = (
      <View style={{ flex: 1, backgroundColor: T.bg, alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: 44, fontWeight: '900', color: T.text }}>➤ Arrows</Text>
        <Text style={{ color: T.accent, marginBottom: 30, fontWeight: '700' }}>Puzzle Escape</Text>
        <Btn T={T} label={`Play  ·  Level ${unlocked}`} onPress={() => play(unlocked)} />
        <Btn T={T} solid={false} label="Levels" onPress={() => setScreen('levels')} />
        <Btn T={T} solid={false} label="Themes" onPress={() => setScreen('themes')} />
      </View>
    );
  }
  return (<><StatusBar barStyle={T.id === 'midnight' || T.id === 'sunset' || T.id === 'neon' ? 'light-content' : 'dark-content'} />{body}</>);
}
