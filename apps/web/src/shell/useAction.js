// Runs a state change and reports the outcome with an Ant Design message.
// A rejected action keeps the page input and shows the rule's own reason.
import {useCallback} from 'react';
import {App} from 'antd';
import {useStore} from './StoreProvider.jsx';

export function useAction() {
  const {update} = useStore();
  const {message} = App.useApp();
  return useCallback(
    (updater, label, success) => {
      try {
        const result = update(updater, label);
        if (success) message.success(typeof success === 'function' ? success(result) : success);
        return {ok: true, result};
      } catch (error) {
        message.error(error.message);
        return {ok: false, error};
      }
    },
    [update, message],
  );
}
