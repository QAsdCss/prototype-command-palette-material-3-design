import {
  AlignJustify,
  CircleDot,
  Copy,
  FileCode2,
  FileJson,
  FilePlus2,
  FileText,
  Keyboard,
  Layers,
  Maximize2,
  MoonStar,
  Palette,
  PanelRight,
  RotateCcw,
  Rows3,
  SlidersHorizontal,
  Sparkles,
  Terminal,
} from 'lucide-react';

interface CommandIconProps {
  name: string;
  className?: string;
}

export function CommandIcon({name, className = 'h-4 w-4'}: CommandIconProps) {
  switch (name) {
    case 'FilePlus2':
      return <FilePlus2 className={className} />;
    case 'Palette':
      return <Palette className={className} />;
    case 'SlidersHorizontal':
      return <SlidersHorizontal className={className} />;
    case 'Copy':
      return <Copy className={className} />;
    case 'MoonStar':
      return <MoonStar className={className} />;
    case 'PanelRight':
      return <PanelRight className={className} />;
    case 'Maximize2':
      return <Maximize2 className={className} />;
    case 'Sparkles':
      return <Sparkles className={className} />;
    case 'Layers':
      return <Layers className={className} />;
    case 'Keyboard':
      return <Keyboard className={className} />;
    case 'RotateCcw':
      return <RotateCcw className={className} />;
    case 'FileJson':
      return <FileJson className={className} />;
    case 'FileCode2':
      return <FileCode2 className={className} />;
    case 'FileText':
      return <FileText className={className} />;
    case 'CircleDot':
      return <CircleDot className={className} />;
    case 'Rows3':
      return <Rows3 className={className} />;
    case 'AlignJustify':
      return <AlignJustify className={className} />;
    default:
      return <Terminal className={className} />;
  }
}
