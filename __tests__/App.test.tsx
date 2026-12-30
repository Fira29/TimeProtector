import React from 'react';
import ReactTestRenderer from 'react-test-renderer';

jest.mock(
  '@react-native-async-storage/async-storage',
  () =>
    require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);

import { EmergencyUnlockModal } from '../src/components/EmergencyUnlockModal';
import { TimeStepper } from '../src/components/TimeStepper';

test('TimeStepper and EmergencyUnlockModal render cleanly', async () => {
  await ReactTestRenderer.act(async () => {
    ReactTestRenderer.create(
      <TimeStepper label="Start" minutes={21 * 60} onChange={() => {}} />,
    );
    ReactTestRenderer.create(
      <EmergencyUnlockModal
        visible={false}
        appLabel="Instagram"
        remainingToday={2}
        onDismiss={() => {}}
        onConfirm={async () => {}}
      />,
    );
  });
});
