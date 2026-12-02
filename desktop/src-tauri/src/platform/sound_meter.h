typedef struct { double quiet_since, voice_since, last, floor, previous; int level; } FTMeter;
int ft_sound_level(FTMeter *m, double rms, double peak, double now);
