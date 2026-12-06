import {
  BookOpen, Calculator, Atom, FlaskConical, Dna, Code2, Cpu, LineChart, Briefcase, Landmark,
  Scale, Stethoscope, PenLine, Languages, Globe2, Brain, Building2, Palette, Sigma, Leaf, Database,
  Baby, Smartphone, Globe, School,
  type LucideIcon,
} from 'lucide-react';

// Fixed map so we only bundle the icons subjects can use (admin picks from these names).
export const SUBJECT_ICONS: Record<string, LucideIcon> = {
  BookOpen, Calculator, Atom, FlaskConical, Dna, Code2, Cpu, LineChart, Briefcase, Landmark,
  Scale, Stethoscope, PenLine, Languages, Globe2, Brain, Building2, Palette, Sigma, Leaf, Database,
  Baby, Smartphone, Globe, School,
};

export function SubjectIcon({ name, className }: { name: string; className?: string }) {
  const Icon = SUBJECT_ICONS[name] ?? BookOpen;
  return <Icon className={className} />;
}
