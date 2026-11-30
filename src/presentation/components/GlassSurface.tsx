import type { ReactNode } from 'react';
import { View, type ViewProps } from 'react-native';

import { colors } from '@/presentation/theme/colors';
import { VisualGradient } from './VisualGradient';

interface GlassSurfaceProps extends ViewProps {
  children: ReactNode;
  className?: string;
  tone?: 'surface' | 'sheet' | 'benefit';
}

/** Lightweight glass-like surface using the existing palette; intentionally avoids runtime blur. */
export function GlassSurface({ children, className = '', tone = 'surface', ...props }: GlassSurfaceProps) {
  return (
    <View
      {...props}
      className={`relative overflow-hidden border border-charcoal bg-surface ${className}`}
      style={[
        {
          elevation: 2,
          shadowColor: colors.charcoal,
          shadowOpacity: 0.18,
          shadowRadius: 10,
          shadowOffset: { width: 0, height: 4 },
        },
        props.style,
      ]}
    >
      <VisualGradient tone={tone} />
      {children}
    </View>
  );
}
