import type { Group } from "@shared/schema";

export function calculateCompatibility(group1: Partial<Group>, group2: Partial<Group>): number {
  let score = 0;
  let totalFactors = 0;

  // Interest overlap (40% weight)
  if (group1.interests && group2.interests) {
    const sharedInterests = group1.interests.filter(interest => 
      group2.interests?.includes(interest)
    );
    const interestScore = (sharedInterests.length / Math.max(group1.interests.length, group2.interests.length)) * 100;
    score += interestScore * 0.4;
    totalFactors += 0.4;
  }

  // Vibe compatibility (30% weight)
  if (group1.vibe && group2.vibe) {
    const vibeCompatibility = getVibeCompatibility(group1.vibe, group2.vibe);
    score += vibeCompatibility * 0.3;
    totalFactors += 0.3;
  }

  // Looking for overlap (20% weight)
  if (group1.lookingFor && group2.lookingFor) {
    const lookingForOverlap = group1.lookingFor.some(item =>
      group2.lookingFor?.some(otherItem => 
        item.toLowerCase().includes(otherItem.toLowerCase()) || 
        otherItem.toLowerCase().includes(item.toLowerCase())
      )
    );
    score += (lookingForOverlap ? 100 : 0) * 0.2;
    totalFactors += 0.2;
  }

  // Size compatibility (10% weight)
  if (group1.memberCount && group2.memberCount) {
    const sizeDiff = Math.abs(group1.memberCount - group2.memberCount);
    const sizeScore = Math.max(0, 100 - (sizeDiff * 20)); // Penalty for size difference
    score += sizeScore * 0.1;
    totalFactors += 0.1;
  }

  return totalFactors > 0 ? Math.round(score / totalFactors) : 0;
}

function getVibeCompatibility(vibe1: string, vibe2: string): number {
  const vibeMatrix: Record<string, Record<string, number>> = {
    "Chill": { "Chill": 100, "Social": 80, "Creative": 70, "Energetic": 50, "Adventure": 40 },
    "Social": { "Social": 100, "Chill": 80, "Energetic": 90, "Creative": 75, "Adventure": 70 },
    "Creative": { "Creative": 100, "Chill": 70, "Social": 75, "Energetic": 60, "Adventure": 55 },
    "Energetic": { "Energetic": 100, "Social": 90, "Adventure": 85, "Chill": 50, "Creative": 60 },
    "Adventure": { "Adventure": 100, "Energetic": 85, "Social": 70, "Creative": 55, "Chill": 40 }
  };

  return vibeMatrix[vibe1]?.[vibe2] || 50; // Default moderate compatibility
}