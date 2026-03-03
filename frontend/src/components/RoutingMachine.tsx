import { useEffect } from 'react';
import L from 'leaflet';
import 'leaflet-routing-machine';
import { useMap } from 'react-leaflet';

interface Props {
    from: [number, number];
    to: [number, number];
    color?: string;
}

export default function RoutingMachine({ from, to, color = '#2563EB' }: Props) {
    const map = useMap();

    useEffect(() => {
        if (!map) return;

        // Fix for leaflet routing machine issue where it can't find marker icons
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const plan = new (L as any).Routing.Plan([
            L.latLng(from[0], from[1]),
            L.latLng(to[0], to[1])
        ], {
            createMarker: function () { return null; }, // We don't want default markers for routing
        });

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const routingControl = (L as any).Routing.control({
            plan,
            routeWhileDragging: false,
            lineOptions: {
                styles: [{ color: color, opacity: 0.8, weight: 4 }],
                extendToWaypoints: true,
                missingRouteTolerance: 0
            },
            addWaypoints: false,
            fitSelectedRoutes: true,
            show: false,
        }).addTo(map);

        try {
            map.fitBounds([from, to], { padding: [80, 80] });
        } catch (e) {
            console.error(e);
        }

        return () => {
            try {
                if (routingControl) map.removeControl(routingControl);
            } catch (e) {
                console.error(e);
            }
        };
    }, [map, from[0], from[1], to[0], to[1], color]);

    return null;
}
