"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import {
  InformationHome,
  sliderHome,
  teamHome,
} from "../_interfaces/wordpress-components";
import { ImageAcf } from "../_interfaces/wordpress-page";
import DesignersSection from "./designers-section";
import GalleryImagesScroll from "./gallery-images-scroll";
import { SliderBrand } from "./slider";
import AOS from "aos";
import "aos/dist/aos.css";

interface Props {
  description?: string;
  team_section?: teamHome;
  information_home: InformationHome;
  slider: sliderHome[];
  carousel_images: ImageAcf[];
}

export function HomeInformation(props: Props) {
  const t = useTranslations();
  const {
    description,
    team_section,
    information_home,
    slider,
    carousel_images,
  } = props;

  useEffect(() => {
    AOS.init({
      duration: 1000,
      easing: "ease-out",
      offset: 80,
      once: false,
    });
  }, []);

  return (
    <section className="container pt-[3px] md:pt-[5px]">
      <div className="px-[15px] md:px-[40px] bg-green pt-[25px] md:pt-[45px]">
        {description && (
          <div
            data-aos="fade-up"
            className="description-home"
            dangerouslySetInnerHTML={{
              __html: description,
            }}
          />
        )}
        {team_section && (
          <section className="pt-[60px] md:pt-[140px]">
            <DesignersSection team={team_section} />
          </section>
        )}
        {information_home && (
          <section className="pt-[60px] md:pt-[185px] pb-[57px] md:pb-[190px]">
            <div className="grid grid-rows gap-[22px] md:gap-[0px] md:grid-cols-3">
              <div
                data-aos="fade-up"
                className="information-home-title font-pp_light"
                dangerouslySetInnerHTML={{
                  __html: information_home.title,
                }}
              />
              <div
                data-aos="fade-up"
                className="col-span-2 information-home-description font-pp_light"
                dangerouslySetInnerHTML={{
                  __html: information_home.description,
                }}
              />
            </div>
          </section>
        )}
      </div>
      {slider && <SliderBrand brands={slider} />}
      <section className="pb-[3px] lg:pb-[5px]">
        {carousel_images && (
          <GalleryImagesScroll
            imageClassName="h-[422px] lg:h-[575px]"
            images={carousel_images}
            altBase={t("home.gallery_alt")}
          />
        )}
      </section>
    </section>
  );
}

export default HomeInformation;
