// Main Menu Section

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Slider } from '@/components/ui/slider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Eye, Search, Users, Shield, Zap, Target, Github } from 'lucide-react';

interface MenuSectionProps {
  onCreateGame: (gridSize: number, maxTurns: number) => void;
  onJoinGame: (gameId: string) => void;
  walletAddress: string | null;
  onConnectWallet: () => Promise<string | null>;
  onConnectManually: (address: string) => boolean;
  onDisconnectWallet?: () => void;
}

export function MenuSection({
  onCreateGame,
  onJoinGame,
  walletAddress,
  onConnectWallet,
  onConnectManually,
  onDisconnectWallet,
}: MenuSectionProps) {
  const [gameId, setGameId] = useState('');
  const [gridSize, setGridSize] = useState(10);
  const [maxTurns, setMaxTurns] = useState(20);
  const [showWalletDialog, setShowWalletDialog] = useState(false);
  const [manualAddress, setManualAddress] = useState('');
  const [showManualInput, setShowManualInput] = useState(false);

  const handleCreate = () => {
    onCreateGame(gridSize, maxTurns);
  };

  const handleJoin = () => {
    if (gameId.trim()) {
      onJoinGame(gameId.trim().toUpperCase());
    }
  };

  const handleConnect = async () => {
    const result = await onConnectWallet();
    if (result) {
      setShowWalletDialog(false);
    }
  };

  const handleManualConnect = () => {
    if (!manualAddress.trim()) return;

    const success = onConnectManually(manualAddress.trim());
    if (success) {
      setShowWalletDialog(false);
      setManualAddress('');
      setShowManualInput(false);
    }
  };

  const formatAddress = (addr: string | null) => {
    if (!addr) return '';
    return `${addr.slice(0, 6)}...${addr.slice(-4)}`;
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Header */}
      <div className="text-center mb-12">
        <div className="flex items-center justify-center gap-3 mb-4">
          <div className="p-3 bg-emerald-500/10 rounded-xl animate-pulse">
            <Eye className="w-10 h-10 text-emerald-400" />
          </div>
          <h1 className="text-5xl font-bold text-white">ZK Hide & Seek</h1>
        </div>
        <p className="text-xl text-slate-400 max-w-md mx-auto">
          Hide on the grid. Seek with ZK proofs.
          <br />
          <span className="text-emerald-400">No cheating possible.</span>
        </p>
        <div className="flex items-center justify-center gap-4 mt-4">
          <div className="flex items-center gap-2 text-sm text-emerald-400">
            <Shield className="w-4 h-4" />
            <span>ZK Commitments</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-blue-400">
            <Zap className="w-4 h-4" />
            <span>Instant Verification</span>
          </div>
          <div className="flex items-center gap-2 text-sm text-purple-400">
            <Target className="w-4 h-4" />
            <span>Distance Hints</span>
          </div>
        </div>
      </div>

      {/* Wallet Status */}
      <div className="mb-8">
        {walletAddress ? (
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-4 py-2">
              <Users className="w-5 h-5 text-emerald-400" />
              <span className="text-emerald-400 font-mono">{formatAddress(walletAddress)}</span>
            </div>
            {onDisconnectWallet && (
              <Button
                variant="outline"
                size="sm"
                onClick={onDisconnectWallet}
                className="border-slate-700 text-slate-400 hover:text-white hover:bg-slate-800"
              >
                Disconnect
              </Button>
            )}
          </div>
        ) : (
          <Dialog open={showWalletDialog} onOpenChange={setShowWalletDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="border-slate-700 text-slate-300 hover:bg-slate-800">
                <Users className="w-4 h-4 mr-2" />
                Connect Wallet
              </Button>
            </DialogTrigger>
            <DialogContent className="bg-slate-900 border-slate-800">
              <DialogHeader>
                <DialogTitle className="text-white">Connect Wallet</DialogTitle>
                <DialogDescription className="text-slate-400">
                  Connect your Freighter wallet or enter address manually
                </DialogDescription>
              </DialogHeader>
              <div className="mt-4 space-y-4">
                {!showManualInput ? (
                  <>
                    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                      <h4 className="text-white font-medium mb-2">Requirements:</h4>
                      <ul className="text-slate-400 text-sm space-y-1">
                        <li>• Freighter wallet extension installed</li>
                        <li>• Switched to TESTNET network</li>
                        <li>• Account funded with test XLM</li>
                      </ul>
                    </div>
                    <Button onClick={handleConnect} className="w-full bg-emerald-600 hover:bg-emerald-700">
                      <Users className="w-4 h-4 mr-2" />
                      Connect Freighter
                    </Button>
                    <div className="relative">
                      <div className="absolute inset-0 flex items-center">
                        <span className="w-full border-t border-slate-700" />
                      </div>
                      <div className="relative flex justify-center text-xs uppercase">
                        <span className="bg-slate-900 px-2 text-slate-500">Or</span>
                      </div>
                    </div>
                    <Button
                      onClick={() => setShowManualInput(true)}
                      variant="outline"
                      className="w-full border-slate-700 text-slate-300 hover:bg-slate-800"
                    >
                      Enter Address Manually
                    </Button>
                    <p className="text-xs text-slate-500 text-center">
                      Don't have Freighter?{' '}
                      <a
                        href="https://freighter.app"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-400 hover:underline"
                      >
                        Install it here
                      </a>
                    </p>
                  </>
                ) : (
                  <>
                    <div className="bg-slate-800/50 border border-slate-700 rounded-lg p-4">
                      <h4 className="text-white font-medium mb-2">Manual Connection</h4>
                      <p className="text-slate-400 text-sm">
                        Enter your Stellar testnet address (starts with G, 56 characters)
                      </p>
                    </div>
                    <Input
                      placeholder="GXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
                      value={manualAddress}
                      onChange={(e) => setManualAddress(e.target.value.toUpperCase())}
                      className="bg-slate-800 border-slate-700 text-white font-mono text-sm"
                      maxLength={56}
                    />
                    <div className="flex gap-2">
                      <Button
                        onClick={() => {
                          setShowManualInput(false);
                          setManualAddress('');
                        }}
                        variant="outline"
                        className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800"
                      >
                        Back
                      </Button>
                      <Button
                        onClick={handleManualConnect}
                        disabled={!manualAddress.trim()}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Connect
                      </Button>
                    </div>
                  </>
                )}
              </div>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Game Options */}
      <div className="grid md:grid-cols-2 gap-6 w-full max-w-3xl">
        {/* Create Game */}
        <Card className="bg-slate-900/50 border-slate-800 hover:border-emerald-500/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Eye className="w-5 h-5 text-emerald-400" />
              Be the Hider
            </CardTitle>
            <CardDescription className="text-slate-400">
              Pick a secret spot. Commit with ZK. Don't get found!
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Grid Size: {gridSize}x{gridSize}
              </label>
              <Slider
                value={[gridSize]}
                onValueChange={([v]) => setGridSize(v)}
                min={5}
                max={15}
                step={1}
              />
            </div>
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Max Turns for Seeker: {maxTurns}
              </label>
              <Slider
                value={[maxTurns]}
                onValueChange={([v]) => setMaxTurns(v)}
                min={5}
                max={50}
                step={5}
              />
            </div>
            <Button
              onClick={handleCreate}
              disabled={!walletAddress}
              className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50"
            >
              Create Game
            </Button>
          </CardContent>
        </Card>

        {/* Join Game */}
        <Card className="bg-slate-900/50 border-slate-800 hover:border-blue-500/50 transition-colors">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-white">
              <Search className="w-5 h-5 text-blue-400" />
              Be the Seeker
            </CardTitle>
            <CardDescription className="text-slate-400">
              Search the grid. Use ZK hints. Find the hider!
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-3 mb-3">
              <p className="text-xs text-amber-400">
                ⚠️ Use a different browser/device than the hider!
              </p>
            </div>
            <Input
              placeholder="Enter Game ID"
              value={gameId}
              onChange={(e) => setGameId(e.target.value.toUpperCase())}
              className="bg-slate-800 border-slate-700 text-white uppercase"
              maxLength={8}
            />
            <Button
              onClick={handleJoin}
              disabled={!walletAddress || !gameId.trim()}
              className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-50"
            >
              Join Game
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* How it Works */}
      <div className="mt-16 grid md:grid-cols-3 gap-6 max-w-4xl">
        <div className="text-center p-4">
          <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-xl font-bold text-emerald-400">1</span>
          </div>
          <h3 className="text-white font-medium mb-2">Hider Commits</h3>
          <p className="text-sm text-slate-400">
            The hider picks a secret location and creates a ZK commitment.
            No one can see where they are!
          </p>
        </div>
        <div className="text-center p-4">
          <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-xl font-bold text-blue-400">2</span>
          </div>
          <h3 className="text-white font-medium mb-2">Seeker Searches</h3>
          <p className="text-sm text-slate-400">
            The seeker clicks on grid cells. Each guess generates a ZK proof
            revealing the distance to the hider.
          </p>
        </div>
        <div className="text-center p-4">
          <div className="w-12 h-12 bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-3">
            <span className="text-xl font-bold text-purple-400">3</span>
          </div>
          <h3 className="text-white font-medium mb-2">ZK Verification</h3>
          <p className="text-sm text-slate-400">
            When found, a ZK proof verifies the win without the hider
            having to trust the seeker!
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="mt-auto pt-16 flex items-center gap-4 text-sm text-slate-500">
        <a
          href="https://github.com/your-repo/zk-hide-seek"
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 hover:text-slate-300 transition-colors"
        >
          <Github className="w-4 h-4" />
          View on GitHub
        </a>
        <span>|</span>
        <span>Built for Stellar Hacks: ZK Gaming</span>
      </div>
    </div>
  );
}
