import type { NativeStackNavigationProp } from '@react-navigation/native-stack';

export type AppStackParamList = {
  Login: undefined;
  Feed: undefined;
  Saved: undefined;
  Detail: { articleId: number };
};

export type AppNavigationProp<T extends keyof AppStackParamList> = NativeStackNavigationProp<
  AppStackParamList,
  T
>;
