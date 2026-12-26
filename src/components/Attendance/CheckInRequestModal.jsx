import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { BUTTON_SHADOW, COLORS } from '../../constants/theme';
import { useAttendance } from '../../context/AttendanceContext';

// 12-hour time as typed by the employee: 6:30, 06:30, 12:05 ...
const HHMM_12 = /^(0?[1-9]|1[0-2]):[0-5]\d$/;

function prettyDate(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
}

function prettyTime(dateStr) {
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return '';
  return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
}

// '6:30' + 'PM' -> '18:30'   ·   '12:05' + 'AM' -> '00:05'   ·   '12:05' + 'PM' -> '12:05'
// Returns null when the text is not a valid 12-hour time.
function to24h(text, period) {
  if (!HHMM_12.test(text)) return null;
  const [h, m] = text.split(':').map(Number);
  let hour = h % 12; // 12 -> 0
  if (period === 'PM') hour += 12;
  return `${String(hour).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

// Typing 630 becomes 6:30, typing 0930 becomes 09:30
function formatTyped(t) {
  const d = t.replace(/\D/g, '').slice(0, 4);
  if (d.length <= 2) return d;
  if (d.length === 3) return `${d[0]}:${d.slice(1)}`;
  return `${d.slice(0, 2)}:${d.slice(2)}`;
}

// 12-hour time box with an AM / PM selector
function TimeBox({ label, value, onChange, period, onPeriod }) {
  return (
    <View className="flex-1 mx-1">
      <Text className="text-xs font-semibold text-[#5B6B8C] mb-1">{label}</Text>
      <TextInput
        value={value}
        onChangeText={(t) => onChange(formatTyped(t))}
        keyboardType="number-pad"
        placeholder="HH:MM"
        placeholderTextColor={COLORS.faint}
        maxLength={5}
        className="bg-[#F4F7FB] border border-[#E3EBF6] rounded-xl px-3 py-3 text-base font-semibold text-[#0B2559] text-center"
      />
      <View className="flex-row mt-2 bg-[#F4F7FB] border border-[#E3EBF6] rounded-xl p-1">
        {['AM', 'PM'].map((p) => {
          const on = period === p;
          return (
            <TouchableOpacity
              key={p}
              onPress={() => onPeriod(p)}
              activeOpacity={0.85}
              className={`flex-1 rounded-lg py-2 items-center ${on ? 'bg-[#0A5BFF]' : ''}`}
            >
              <Text className={`text-xs font-bold ${on ? 'text-white' : 'text-[#5B6B8C]'}`}>{p}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// Forgot to check out on an earlier day: enter that day's check-out time and today's
// check-in time (12-hour with AM/PM). The top role approves; then check-in works and is
// saved with that time. The server still receives 24-hour HH:MM.
export default function CheckInRequestModal({ visible, onClose, gate }) {
  const { requestCheckIn, requestUsage } = useAttendance();
  const [usage, setUsage] = useState(null);
  const [prevOut, setPrevOut] = useState('');
  const [prevOutPeriod, setPrevOutPeriod] = useState('PM'); // people usually leave in the evening
  const [checkInTime, setCheckInTime] = useState('');
  const [checkInPeriod, setCheckInPeriod] = useState('AM'); // ...and arrive in the morning
  const [reason, setReason] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (visible) {
      setPrevOut('');
      setPrevOutPeriod('PM');
      setCheckInTime('');
      setCheckInPeriod('AM');
      setReason('');
      setUsage(null);
      requestUsage().then(setUsage).catch(() => {}); // the warning is optional, never block the form
    }
  }, [visible]);

  const prevOut24 = to24h(prevOut, prevOutPeriod);
  const checkIn24 = to24h(checkInTime, checkInPeriod);

  const send = async () => {
    if (!prevOut24 || !checkIn24) {
      Alert.alert('Enter both times', 'Use the 12-hour format and pick AM or PM, for example 6:30 PM and 9:35 AM.');
      return;
    }
    setSending(true);
    try {
      const res = await requestCheckIn({ prevCheckOut: prevOut24, checkIn: checkIn24, reason: reason.trim() });
      onClose();
      Alert.alert(res.warning ? '⚠️ Request sent' : 'Request sent', res.message || 'You can check in as soon as it is approved.');
    } catch (e) {
      Alert.alert('Could not send request', e.message);
    } finally {
      setSending(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="justify-end"
        style={{ backgroundColor: 'rgba(11,37,89,0.45)', flex: 1 }}
      >
        <View className="bg-white rounded-t-3xl px-5 pt-5 pb-8">
          <View className="flex-row items-center mb-3">
            <Text className="flex-1 text-lg font-bold text-[#0B2559]">Request check-in</Text>
            <TouchableOpacity onPress={onClose} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Ionicons name="close" size={22} color={COLORS.soft} />
            </TouchableOpacity>
          </View>

          <View className="bg-[#FFF4D6] rounded-xl px-3 py-2.5 mb-4">
            <Text className="text-xs text-[#9A6B00]">
              You did not check out on {prettyDate(gate?.prevDate)}
              {gate?.prevCheckIn ? ` (checked in at ${prettyTime(gate.prevCheckIn)})` : ''}. Enter the two times
              below and choose AM or PM. Once the top role approves, that check-out is saved and you can check in.
            </Text>
          </View>

          {usage && (
            <View className={`rounded-xl px-3 py-2.5 mb-4 flex-row ${usage.used >= usage.limit ? 'bg-[#FDE8E8]' : 'bg-[#E8F0FF]'}`}>
              <Ionicons
                name={usage.used >= usage.limit ? 'warning-outline' : 'information-circle-outline'}
                size={16}
                color={usage.used >= usage.limit ? '#B42318' : COLORS.blue}
              />
              <Text className={`flex-1 text-xs ml-2 ${usage.used >= usage.limit ? 'text-[#B42318]' : 'text-[#0B2559]'}`}>
                {usage.used > usage.limit
                  ? `${usage.used} check-in requests sent this month, over the limit of ${usage.limit}. You can still send; the approver will see a warning.`
                  : `${usage.used} of ${usage.limit} check-in requests used this month.${usage.used === usage.limit ? ' The next one will show a warning.' : ''}`}
              </Text>
            </View>
          )}

          <View className="flex-row">
            <TimeBox
              label={`Check-out on ${prettyDate(gate?.prevDate)}`}
              value={prevOut}
              onChange={setPrevOut}
              period={prevOutPeriod}
              onPeriod={setPrevOutPeriod}
            />
            <TimeBox
              label="Check-in today"
              value={checkInTime}
              onChange={setCheckInTime}
              period={checkInPeriod}
              onPeriod={setCheckInPeriod}
            />
          </View>

          {(prevOut24 || checkIn24) && (
            <Text className="text-[11px] text-[#7A8AA8] mt-2 mx-1">
              {prevOut24 ? `Check-out ${prevOut}${' '}${prevOutPeriod}` : 'Check-out —'}
              {'  ·  '}
              {checkIn24 ? `Check-in ${checkInTime} ${checkInPeriod}` : 'Check-in —'}
            </Text>
          )}

          <Text className="text-xs font-semibold text-[#5B6B8C] mt-4 mb-1 mx-1">Reason (optional)</Text>
          <TextInput
            value={reason}
            onChangeText={setReason}
            placeholder="e.g. Phone battery died"
            placeholderTextColor={COLORS.faint}
            className="bg-[#F4F7FB] border border-[#E3EBF6] rounded-xl px-3 py-3 text-sm text-[#0B2559] mx-1"
          />

          <TouchableOpacity
            className="bg-[#0A5BFF] rounded-2xl py-3.5 items-center flex-row justify-center mt-5"
            style={BUTTON_SHADOW}
            onPress={send}
            disabled={sending}
            activeOpacity={0.85}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="paper-plane-outline" size={18} color="#FFFFFF" />
                <Text className="text-white font-semibold text-sm ml-2">Send request</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}