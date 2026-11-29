import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { Text } from '../ui/Text';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Pip } from '../ui/Pip';
import { C } from '../ui/theme';
import { PIPS } from '../logic/hydration';
import { companionById } from '../logic/companion';
import { useStore } from '../store';

export function Pips() {
  const { state, unlocked, update, vitality } = useStore();
  const buddy = companionById(state.companionId);
  const penguin = buddy.species === 'penguin';
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }} edges={['top']}>
      <ScrollView contentContainerStyle={{ padding: 20, gap: 14 }}>
        <View accessible accessibilityLabel={`Your pond buddy: ${buddy.name}, ${buddy.title}. ${buddy.blurb}`} style={{ backgroundColor: C.blueSoft, borderRadius: 28, padding: 18, gap: 10 }}>
          <Text style={{ fontSize: 14, fontWeight: '800', color: C.sub }}>YOUR POND BUDDY</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <Pip companion={buddy} size={96} vitality={Math.max(60, vitality.value)} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text style={{ fontSize: 24, fontWeight: '800', color: C.ink }}>{buddy.name}</Text>
              <Text style={{ fontSize: 15, fontWeight: '800', color: C.blue }}>{buddy.title.charAt(0).toUpperCase() + buddy.title.slice(1)}</Text>
            </View>
          </View>
          <Text style={{ fontSize: 15, fontWeight: '600', color: C.sub }}>{buddy.blurb}</Text>
          <Text style={{ fontSize: 14, fontWeight: '700', color: C.ink }}>
            {penguin
              ? 'Picked from your answers. Pip stays on your Today screen, wearing the colourway you choose below.'
              : `Picked from your answers. ${buddy.name} stays on your Today screen. The Pips below are collectibles you earn with streaks.`}
          </Text>
        </View>

        <Text style={{ fontSize: 30, fontWeight: '800', color: C.ink, marginTop: 6 }}>Your Pips</Text>
        <Text style={{ color: C.sub, fontWeight: '700' }}>{unlocked.length} of {PIPS.length} collected</Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
          {PIPS.map((p) => {
            const open = unlocked.includes(p.id);
            const active = state.activePip === p.id;
            return (
              <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={open ? `Choose ${p.name}` : `${p.name}, locked: ${p.unlock}`} disabled={!open} onPress={() => update({ activePip: p.id })}
                style={{ width: '47%', backgroundColor: C.card, borderRadius: 24, padding: 14, alignItems: 'center', gap: 4, borderWidth: 3, borderColor: active ? C.blue : 'transparent', opacity: open ? 1 : 0.55 }}>
                <Pip def={open ? p : { ...p, body: '#C9D6DF', belly: '#E4ECF2', gill: '#AAB9C4' }} size={100} />
                <Text style={{ fontWeight: '800', color: C.ink, fontSize: 16 }}>{p.name}</Text>
                <Text style={{ fontWeight: '700', color: C.sub, fontSize: 13, textAlign: 'center' }}>{open ? (active ? (penguin ? 'In your pond' : 'Favourite') : 'Tap to use') : `Unlock: ${p.unlock}`}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
