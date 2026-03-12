import { MahjongBoard } from '@/components/mahjong/board';

export default function Home() {
  return (
    <main className="min-h-screen bg-gradient-to-b from-gray-900 to-gray-800 py-4">
      <div className="container mx-auto">
        <MahjongBoard />
      </div>
    </main>
  );
}
