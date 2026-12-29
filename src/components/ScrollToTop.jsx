import { Component, useEffect } from "react";
import { useLocation, useNavigationType } from "react-router";
import { getAppScroller, getPageScroller } from "./ui/appScroll";

const places = new Map(); // how far each page in the history was scrolled when it was left

class Leaving extends Component {
  getSnapshotBeforeUpdate({ entry }) {
    if (entry !== this.props.entry) places.set(entry, getPageScroller().scrollTop);
    return null;
  }

  componentDidUpdate() {}

  render() {
    return null;
  }
}

// A new page opens at its top. The signed-in pages scroll inside the area under
// their bar (AppLayout), which stays mounted between a section's pages; the public
// pages do that on a computer (PublicScroll); elsewhere the window scrolls.
// Back to a public page finds it where it was left. The signed-in ones load what
// they show, so they open at the top then too.
const ScrollToTop = () => {
  const { pathname, hash, key } = useLocation();
  const back = useNavigationType() === "POP" && !hash;

  useEffect(() => {
    const top = (back && !document.querySelector(".ui-app") && places.get(key)) || 0;
    window.scrollTo(0, top);
    getAppScroller()?.scrollTo(0, top);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname]);

  return <Leaving entry={key} />;
};

export default ScrollToTop;
