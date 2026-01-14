import { SafeDatabaseUser as User, FakeSOSocket as Socket } from '../types/types';

interface UserContextType {
  user: User | null;
  socket: Socket | null;
  themeColor: string;
  setThemeColor: (color: string) => void;
}
