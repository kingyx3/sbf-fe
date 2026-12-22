import { fetchCSV } from './useFetchCSV';
import { httpsCallable } from 'firebase/functions';
import { getCSVFromIndexedDB, saveCSVToIndexedDB } from '../utils/indexedDB';

jest.mock('../config/firebaseConfig', () => ({ functions: {} }));
jest.mock('../config/testData', () => []);
jest.mock('../config/envConfig', () => ({ envVars: {} }));
jest.mock('firebase/functions', () => ({ httpsCallable: jest.fn() }));
jest.mock('../utils/indexedDB', () => ({
  getCSVFromIndexedDB: jest.fn(),
  saveCSVToIndexedDB: jest.fn(),
}));

const args = { userId: 'test-uid', paymentDocCount: 2, sbfCode: 'Jul2025' };
const fresh = [{ sbfCode: 'Jul2025', nearest_mrt: 'Correct station' }];
const old = [{ sbfCode: 'Jul2025', nearest_mrt: null }];
const TTL = 30 * 60 * 1000;
let call;

beforeEach(() => {
  jest.clearAllMocks();
  getCSVFromIndexedDB.mockResolvedValue(null);
  saveCSVToIndexedDB.mockResolvedValue(undefined);
  call = jest.fn().mockResolvedValue({data: {data: fresh}});
  httpsCallable.mockReturnValue(call);
});

test('uses a fresh scoped cache without calling Firebase', async () => {
  getCSVFromIndexedDB.mockResolvedValue({data: old, timestamp: Date.now() - 1000});
  expect(await fetchCSV(args)).toEqual(old);
  expect(getCSVFromIndexedDB).toHaveBeenCalledWith(args.userId, args.paymentDocCount, TTL, args.sbfCode);
  expect(call).not.toHaveBeenCalled();
});

test('expired cache pulls the corrected bundle and replaces only the scoped cache entry', async () => {
  getCSVFromIndexedDB.mockResolvedValue({data: old, timestamp: Date.now() - TTL});
  expect(await fetchCSV(args)).toEqual(fresh);
  expect(call).toHaveBeenCalledWith({sbfCode: args.sbfCode});
  expect(saveCSVToIndexedDB).toHaveBeenCalledWith(args.userId, fresh, args.paymentDocCount, args.sbfCode);
});

test('failed refresh does not return expired supply as a successful query', async () => {
  getCSVFromIndexedDB.mockResolvedValue({data: old, timestamp: Date.now() - TTL});
  call.mockRejectedValue({code: 'permission-denied'});
  const errorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    await expect(fetchCSV(args)).rejects.toEqual({code: 'permission-denied'});
    expect(saveCSVToIndexedDB).not.toHaveBeenCalled();
  } finally {
    errorSpy.mockRestore();
  }
});

test('a cache storage failure does not discard data returned by Firebase', async () => {
  saveCSVToIndexedDB.mockRejectedValue(new Error('storage unavailable'));
  const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
  try {
    expect(await fetchCSV(args)).toEqual(fresh);
  } finally {
    warn.mockRestore();
  }
});
