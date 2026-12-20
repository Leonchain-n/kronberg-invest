export interface CryptoDepositMethod {
  id: string;
  label: string;
  network: string;
  address: string;
}

export const CRYPTO_DEPOSIT_METHODS: CryptoDepositMethod[] = [
  {
    id: 'eth',
    label: 'Ethereum',
    network: 'ETH / ERC-20',
    address: '0x97094CC7852D31433058F77C56A578ca9bc3a267',
  },
  {
    id: 'solana',
    label: 'Solana',
    network: 'SOL',
    address: 'H5SnwTPn2rcGyQQbC6x4QLKJTXTrLxf62YuRJ7ZmgKjt',
  },
  {
    id: 'xrp',
    label: 'XRP',
    network: 'XRP Ledger',
    address: 'rMxiDEF5RAfEDSaoo6jP5NkfPiFWFc8pXe',
  },
  {
    id: 'bnb',
    label: 'BNB',
    network: 'BNB Chain / BEP-20',
    address: '0x97094CC7852D31433058F77C56A578ca9bc3a267',
  },
  {
    id: 'usdt-trc20',
    label: 'USDT',
    network: 'TRC-20',
    address: 'TJgFinbKXC4mwm7eZ1z4FWahts7Jmp6s8q',
  },
  {
    id: 'btc',
    label: 'Bitcoin',
    network: 'Bitcoin',
    address: 'bc1qjgl5xkdl9fmp2z4ncaxup346z86jw7zz8wjxkr',
  },
];

export const getCryptoDepositMethod = (id: string): CryptoDepositMethod =>
  CRYPTO_DEPOSIT_METHODS.find((method) => method.id === id) || CRYPTO_DEPOSIT_METHODS[0];
