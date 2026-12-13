import React from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Text } from '../ui/Text';
import { Screen } from '../ui/Screen';
import { Pip } from '../ui/Pip';
import { Icon } from '../ui/Icon';
import { cardShadow, space, type, useTheme } from '../ui/theme';
import { SKINS } from '../logic/hydration';
import { GEAR } from '../logic/gear';
import { useStore } from '../store';

export function Pips({ pro = false, onLockedPress }: { pro?: boolean; onLockedPress?: () => void } = {}) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const { state, unlocked, update } = useStore();
  const cardWidth = Math.floor((width - space.screen * 2 - space.md) / 2);

  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.screen, paddingTop: space.sm, paddingBottom: space.xl, gap: space.md }} showsVerticalScrollIndicator={false}>
        <View>
          <Text accessibilityRole="header" style={{ ...type.largeTitle, color: colors.ink }}>Pips</Text>
          <Text style={{ ...type.callout, color: colors.sub }}>{`${unlocked.length} of ${SKINS.length} axolotl colors unlocked`}</Text>
        </View>

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.md }}>
          {SKINS.map((p) => {
            const open = unlocked.includes(p.id) || pro;
            const active = state.activePip === p.id;
            return (
              <Pressable
                key={p.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active, disabled: false }}
                accessibilityLabel={open ? (active ? `${p.name}, in your pond` : `Choose ${p.name}`) : `${p.name}, locked. Unlock with Pondly Pro or ${p.unlock}`}
                onPress={() => {
                  if (!open) { onLockedPress?.(); return; }
                  update({ activePip: p.id });
                }}
                style={({ pressed }) => [
                  { width: cardWidth, borderRadius: 24, backgroundColor: colors.card, padding: 10, paddingBottom: 14, borderWidth: 2, borderColor: active ? colors.blue : 'transparent', transform: [{ scale: pressed ? 0.97 : 1 }] },
                  cardShadow(colors),
                ]}
              >
                <View style={{ height: cardWidth - 36, borderRadius: 18, backgroundColor: open ? colors.sky : colors.bg, alignItems: 'center', justifyContent: 'center' }}>
                  <Pip size={cardWidth - 40} skinId={p.id} muted={!open} mood={open ? 'happy' : 'sleepy'} />
                  {(active || !open) && (
                    <View style={{ position: 'absolute', top: 8, right: 8, width: 28, height: 28, borderRadius: 14, backgroundColor: active ? colors.blue : colors.card, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name={active ? 'check' : 'lock'} size={15} color={active ? colors.onPrimary : colors.sub} strokeWidth={2.4} />
                    </View>
                  )}
                </View>
                <Text style={{ ...type.headline, color: colors.ink, marginTop: 10, paddingHorizontal: 4 }}>{p.name}</Text>
                <Text style={{ ...type.caption, color: active ? colors.blue : colors.sub, paddingHorizontal: 4 }}>{open ? (active ? 'In your pond' : 'Tap to swim') : `Unlock: ${p.unlock}`}</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={{ gap: space.sm, marginTop: space.sm }}>
          <Text style={{ ...type.title2, color: colors.ink }}>Gear from daily chests</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {GEAR.map((g) => {
              const owned = state.ownedGear.includes(g.id);
              const worn = state.equippedGear.includes(g.id);
              return (
                <Pressable
                  key={g.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: worn, disabled: !owned }}
                  accessibilityLabel={owned ? `${worn ? 'Take off' : 'Wear'} ${g.name}` : `${g.name}, not found yet`}
                  disabled={!owned}
                  onPress={() => update({ equippedGear: worn ? state.equippedGear.filter((x) => x !== g.id) : [...state.equippedGear, g.id] })}
                  style={{ height: 40, paddingHorizontal: 16, borderRadius: 20, flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: worn ? colors.blue : colors.card, opacity: owned ? 1 : 0.55 }}
                >
                  {!owned && <Icon name="lock" size={14} color={colors.sub} />}
                  <Text style={{ ...type.subhead, fontWeight: '600', color: worn ? colors.onPrimary : colors.ink }}>{g.name}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={{ ...type.caption, color: colors.sub }}>Reach your daily goal to open a chest. Gear shows on the Pip in your pond.</Text>
        </View>
      </ScrollView>
    </Screen>
  );
}
