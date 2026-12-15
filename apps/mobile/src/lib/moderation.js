// apps/mobile/src/lib/moderation.js
// Action menus and the block confirmation, shared by comments and the team list.
import { ActionSheetIOS, Alert, Platform } from 'react-native';

/** Show actions as `[label, onPress, { destructive }]`. Android alerts fit at most 3 buttons. */
export function showActions(title, actions) {
  if (!actions.length) return;
  if (Platform.OS === 'ios') {
    ActionSheetIOS.showActionSheetWithOptions(
      {
        title,
        options: [...actions.map((a) => a[0]), 'Cancel'],
        destructiveButtonIndex: actions
          .map((a, i) => (a[2]?.destructive ? i : -1))
          .filter((i) => i >= 0),
        cancelButtonIndex: actions.length,
      },
      (i) => actions[i]?.[1](),
    );
    return;
  }
  const buttons = actions.map(([text, onPress, opts]) => ({
    text,
    onPress,
    style: opts?.destructive ? 'destructive' : 'default',
  }));
  if (buttons.length < 3) buttons.push({ text: 'Cancel', style: 'cancel' });
  Alert.alert(title, undefined, buttons, { cancelable: true });
}

export function confirmBlock(name, onConfirm) {
  Alert.alert(
    `Block ${name}?`,
    "You won't see their comments or get notified about their comments and mentions. " +
      "They aren't told. You can unblock them under Account › Blocked users.",
    [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Block', style: 'destructive', onPress: onConfirm },
    ],
  );
}
