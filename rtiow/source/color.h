//
// Created by Lenovo on 2026/11/22.
//

#ifndef CLIONPROJECTS_COLOR_H
#define CLIONPROJECTS_COLOR_H
#include"vec3.h"
#include"interval.h"
#include"rt.h"
using color=vec3;
inline double linear_to_gamma(double linear_component) {
    if (linear_component>0)
        return std::sqrt(linear_component);
    return 0;
}
void write_color(std::ostream& out,const color& pixel_color) {
    auto r=pixel_color.x();
    auto g=pixel_color.y();
    auto b=pixel_color.z();
    r=linear_to_gamma(r);
    g=linear_to_gamma(g);
    b=linear_to_gamma(b);
    static const interval intensity(.000,.999);
    int ir=int(256*intensity.clamp(r));
    int ig=int(256*intensity.clamp(g));
    int ib=int(256*intensity.clamp(b));
    out<<ir<<' '<<ig<<' '<<ib<<'\n';
}
#endif //CLIONPROJECTS_COLOR_H
