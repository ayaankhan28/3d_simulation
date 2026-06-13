import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';

const LETTERS = ['A', 'B', 'C', 'D'];

export default function QuizPanel({ values, question, options, selected, onSelect, onPlay, playing }) {
  return (
    <View style={styles.panel}>
      {/* Values row */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.valuesRow}>
        {values.map((v, i) => (
          <View key={i} style={styles.chip}>
            <Text style={styles.chipLabel}>{v.label}</Text>
            <Text style={styles.chipValue}>{v.value}</Text>
            {!!v.unit && <Text style={styles.chipUnit}>{v.unit}</Text>}
          </View>
        ))}
      </ScrollView>

      {/* Question */}
      <Text style={styles.question}>{question}</Text>

      {/* Options */}
      <View style={styles.options}>
        {options.map((opt, i) => {
          const isSelected = selected === i;
          return (
            <TouchableOpacity
              key={i}
              style={[styles.option, isSelected && styles.optionActive, playing && styles.optionDim]}
              onPress={() => !playing && onSelect(i)}
              disabled={playing}
              activeOpacity={0.75}
            >
              <View style={[styles.badge, isSelected && styles.badgeActive]}>
                <Text style={[styles.badgeText, isSelected && styles.badgeTextActive]}>
                  {LETTERS[i]}
                </Text>
              </View>
              <Text style={[styles.optText, isSelected && styles.optTextActive]} numberOfLines={2}>
                {opt.label}
              </Text>
              {isSelected && <Text style={styles.checkmark}>✓</Text>}
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Play button or playing indicator */}
      {selected !== null && !playing && (
        <TouchableOpacity style={styles.playBtn} onPress={onPlay} activeOpacity={0.85}>
          <Text style={styles.playText}>▶  Play & See the Result!</Text>
        </TouchableOpacity>
      )}
      {playing && (
        <View style={styles.runningBadge}>
          <Text style={styles.runningText}>⏱  Simulation running…</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    flex: 1,
    backgroundColor: '#111827',
    borderTopWidth: 1,
    borderTopColor: '#1f2937',
    padding: 12,
    gap: 8,
  },
  valuesRow: { gap: 8, paddingBottom: 2 },
  chip: {
    backgroundColor: '#1f2937',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: 'center',
    minWidth: 64,
  },
  chipLabel: { color: '#6b7280', fontSize: 9, fontWeight: '700', letterSpacing: 0.5 },
  chipValue: { color: '#fff', fontSize: 15, fontWeight: '800', marginVertical: 1 },
  chipUnit:  { color: '#4b5563', fontSize: 9 },

  question: { color: '#d1d5db', fontSize: 12, lineHeight: 17, fontWeight: '500' },

  options: { gap: 5 },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1f2937',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1.5,
    borderColor: '#374151',
    gap: 10,
  },
  optionActive: { borderColor: '#2ed573', backgroundColor: '#0a1f13' },
  optionDim:   { opacity: 0.55 },
  badge: {
    width: 24, height: 24, borderRadius: 12,
    backgroundColor: '#374151',
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  badgeActive: { backgroundColor: '#2ed573' },
  badgeText:       { color: '#9ca3af', fontSize: 11, fontWeight: '700' },
  badgeTextActive: { color: '#0a1f13' },
  optText:       { flex: 1, color: '#9ca3af', fontSize: 11.5, lineHeight: 16 },
  optTextActive: { color: '#2ed573', fontWeight: '600' },
  checkmark: { color: '#2ed573', fontSize: 14, fontWeight: '700' },

  playBtn: {
    backgroundColor: '#2ed573',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 2,
  },
  playText: { color: '#0a1f13', fontSize: 14, fontWeight: '800' },
  runningBadge: {
    backgroundColor: '#1f2937',
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
    marginTop: 2,
    borderWidth: 1,
    borderColor: '#374151',
  },
  runningText: { color: '#6b7280', fontSize: 13 },
});
